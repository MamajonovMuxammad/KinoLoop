import { eq } from "drizzle-orm";
import type { Pool } from "pg";
import type { Database } from "@/db/client";
import { titleKinds, type TitleKind } from "@/db/enums";
import { chunks } from "@/db/helpers";
import { syncRun } from "@/db/schema";
import { findDue, findFetched, purgeStale, removeTitles, saveTitles } from "@/modules/catalog";
import { FormatError, type CatalogSource, type SourcePage, type SourceTitle } from "./source";

/** Произвольное число: замок, чтобы два импорта не шли одновременно. */
const LOCK_ID = 5_434_002;
const DAY_MS = 86_400_000;
const BATCH = 20;
/** Сколько записей запрашиваем одновременно. Темп всё равно держит клиент источника. */
const PARALLEL = 5;
/** Столько испорченных записей без единой хорошей означает, что формат изменился. */
const BROKEN_LIMIT = 5;
const NEW_PAGES = 10;

/** Дни. Условия TMDB разрешают хранить 6 месяцев, стираем с запасом. */
export const RETENTION = { frequent: 7, usual: 60, purge: 170, recentRelease: 365, newRelease: 120 };

type Progress = { saved: number; skipped: number; ready: number };

type Options = {
  db: Database;
  pool: Pool;
  source: CatalogSource;
  mode: "full" | "refresh";
  /** Сколько фильмов и сериалов нужно в каталоге. Для полного импорта. */
  targets: Record<TitleKind, number>;
  /** Скачать заново и то, что получено недавно. */
  force?: boolean;
  /** Подменяется в тестах. */
  now?: Date;
  onProgress?: (progress: Progress) => void;
};

/** Выполняет действие, только если импорт сейчас не идёт. */
export async function withSyncLock<T>(pool: Pool, action: () => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    const { rows } = await client.query("select pg_try_advisory_lock($1) as locked", [LOCK_ID]);
    if (!rows[0].locked) throw new Error("Импорт уже идёт, дождитесь его окончания");
    try {
      return await action();
    } finally {
      await client.query("select pg_advisory_unlock($1)", [LOCK_ID]);
    }
  } finally {
    client.release();
  }
}

export function runSync(options: Options): Promise<Progress> {
  return withSyncLock(options.pool, () => run(options));
}

async function run({ db, source, mode, targets, force = false, now, onProgress }: Options): Promise<Progress> {
  const startedAt = now ?? new Date();
  const daysAgo = (days: number) => new Date(startedAt.getTime() - days * DAY_MS);
  const dateAgo = (days: number) => daysAgo(days).toISOString().slice(0, 10);

  // Замок у нас, значит «идущие» записи остались от процесса, который оборвали.
  await db
    .update(syncRun)
    .set({ status: "failed", error: "Импорт был прерван", finishedAt: new Date() })
    .where(eq(syncRun.status, "running"));
  const [{ id: runId }] = await db.insert(syncRun).values({ mode, status: "running" }).returning({ id: syncRun.id });
  const progress: Progress = { saved: 0, skipped: 0, ready: 0 };
  const record = (values: Partial<typeof syncRun.$inferInsert> = {}) =>
    db.update(syncRun).set({ saved: progress.saved, skipped: progress.skipped, ...values }).where(eq(syncRun.id, runId));

  /** Скачивает и сохраняет одну пачку, возвращает число сохранённых. */
  async function load(kind: TitleKind, ids: number[]): Promise<number> {
    const { titles, missing, broken } = await fetchAll(source, kind, ids);
    const allowed = titles.filter((item) => !item.adult);
    await saveTitles(db, allowed, now ?? new Date());
    await removeTitles(db, kind, titles.filter((item) => item.adult).map((item) => item.tmdbId));
    progress.saved += allowed.length;
    progress.skipped += missing + broken + titles.length - allowed.length;
    await record();
    onProgress?.(progress);
    return allowed.length;
  }

  /** Листает список источника, пока не наберётся `target` записей. Готовые не скачивает. */
  async function walk(kind: TitleKind, list: (page: number) => Promise<SourcePage>, target: number, maxPages = Infinity) {
    let count = 0;
    const seen = new Set<number>();
    for (let page = 1; count < target && page <= maxPages; page++) {
      const { ids, lastPage } = await list(page);
      // Список меняется во время листания, одна запись может прийти дважды.
      const fresh = ids.filter((id) => !seen.has(id));
      fresh.forEach((id) => seen.add(id));
      const done = force ? new Set<number>() : await findFetched(db, kind, fresh, daysAgo(RETENTION.frequent));
      count += done.size;
      progress.ready += done.size;
      const wanted = fresh.filter((id) => !done.has(id)).slice(0, Math.max(0, target - count));
      if (wanted.length) count += await load(kind, wanted);
      if (lastPage) break;
    }
  }

  async function refresh() {
    const due = await findDue(db, {
      usual: daysAgo(RETENTION.usual), frequent: daysAgo(RETENTION.frequent), recentSince: dateAgo(RETENTION.recentRelease),
    });
    for (const kind of titleKinds) {
      for (const part of chunks(due.filter((item) => item.kind === kind), BATCH)) {
        await load(kind, part.map((item) => item.tmdbId));
      }
      await walk(kind, (page) => source.listNew(kind, page, dateAgo(RETENTION.newRelease)), Infinity, NEW_PAGES);
    }
  }

  try {
    try {
      if (mode === "refresh") await refresh();
      else for (const kind of titleKinds) await walk(kind, (page) => source.listPopular(kind, page), targets[kind]);
    } finally {
      // Срок хранения соблюдаем, даже если источник недоступен.
      await purgeStale(db, daysAgo(RETENTION.purge));
    }
    await record({ status: "ok", finishedAt: new Date() });
    return progress;
  } catch (error) {
    await record({ status: "failed", error: error instanceof Error ? error.message.slice(0, 1000) : String(error), finishedAt: new Date() });
    throw error;
  }
}

async function fetchAll(source: CatalogSource, kind: TitleKind, ids: number[]) {
  const titles: SourceTitle[] = [];
  const broken: FormatError[] = [];
  let missing = 0;
  for (const part of chunks(ids, PARALLEL)) {
    const answers = await Promise.all(
      part.map((id) =>
        source.getTitle(kind, id).catch((error: unknown) => {
          if (error instanceof FormatError) return error;
          throw error;
        }),
      ),
    );
    for (const answer of answers) {
      if (answer === null) missing++;
      else if (answer instanceof FormatError) broken.push(answer);
      else titles.push(answer);
    }
  }
  if (titles.length === 0 && broken.length >= BROKEN_LIMIT) throw broken[0];
  return { titles, missing, broken: broken.length };
}
