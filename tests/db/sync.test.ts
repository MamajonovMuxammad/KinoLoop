import { count, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { syncRun, title } from "@/db/schema";
import { saveTitles } from "@/modules/catalog";
import { FormatError, runSync, type CatalogSource } from "@/modules/sync";
import { demoTitles } from "../../scripts/demo-data";
import { createTestDb } from "../support/db";
import { makeTitle, TRUNCATE } from "../support/title";

let test: Awaited<ReturnType<typeof createTestDb>>;
beforeAll(async () => {
  test = await createTestDb();
}, 30_000);
afterAll(() => test?.pool.end());
beforeEach(() => test.pool.query(TRUNCATE));

const now = new Date("2026-12-24T12:00:00Z");
const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000);

/** Источник: страницы с номерами фильмов. Ошибка вместо страницы имитирует обрыв. */
function source(pages: (number[] | Error)[], overrides: Partial<CatalogSource> = {}) {
  const getTitle = vi.fn<CatalogSource["getTitle"]>(async (kind, id) => ({ ...makeTitle(id, { kind }), adult: false }));
  const empty = { ids: [], received: 0, lastPage: true };
  const made: CatalogSource = {
    listPopular: async (kind, page) => {
      if (kind === "tv") return empty;
      const ids = pages[page - 1] ?? [];
      if (ids instanceof Error) throw ids;
      return { ids, received: ids.length, lastPage: page >= pages.length };
    },
    listNew: async () => empty,
    getTitle,
    ...overrides,
  };
  return { made, getTitle };
}

const sync = (made: CatalogSource, options = {}) =>
  runSync({ db: test.db, pool: test.pool, source: made, mode: "full", targets: { movie: 100, tv: 100 }, now, ...options });
const total = async () => (await test.db.select({ n: count() }).from(title))[0].n;
const runs = () => test.db.select().from(syncRun).orderBy(syncRun.id);

describe("полный импорт", () => {
  it("сохраняет все страницы и ведёт журнал", async () => {
    expect(await sync(source([[1, 2], [3]]).made)).toMatchObject({ saved: 3, skipped: 0 });
    expect(await total()).toBe(3);
    expect(await runs()).toMatchObject([{ mode: "full", status: "ok", saved: 3, error: null }]);
  });

  it("после обрыва сохранённое цело, повторный запуск продолжает и не качает готовое", async () => {
    await expect(sync(source([[1, 2], new Error("сеть пропала")]).made)).rejects.toThrow("сеть пропала");
    expect(await total()).toBe(2);
    expect(await runs()).toMatchObject([{ status: "failed", saved: 2, error: "сеть пропала" }]);

    const second = source([[1, 2], [3]]);
    await sync(second.made);
    expect(second.getTitle.mock.calls.map(([, id]) => id)).toEqual([3]);
    expect(await total()).toBe(3);
  });

  it("останавливается на заданном количестве", async () => {
    await sync(source([[1, 2], [3, 4], new Error("лишняя страница")]).made, { targets: { movie: 3, tv: 0 } });
    expect(await total()).toBe(3);
  });

  it("испорченную, удалённую и взрослую запись пропускает, взрослую убирает из базы", async () => {
    await saveTitles(test.db, [makeTitle(4)], daysAgo(30));
    const { made } = source([[1, 2, 3, 4]], {
      getTitle: async (kind, id) => {
        if (id === 1) throw new FormatError("формат");
        if (id === 2) return null;
        return { ...makeTitle(id, { kind }), adult: id === 4 };
      },
    });
    expect(await sync(made)).toMatchObject({ saved: 1, skipped: 3 });
    expect((await test.db.select().from(title)).map((t) => t.tmdbId)).toEqual([3]);
  });

  it("если испорчена вся страница, останавливается с причиной", async () => {
    const { made } = source([[1, 2, 3, 4, 5]], { getTitle: async () => { throw new FormatError("формат изменился"); } });
    await expect(sync(made)).rejects.toThrow("формат изменился");
    expect(await runs()).toMatchObject([{ status: "failed" }]);
  });

  it("второй импорт одновременно не запускается", async () => {
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    const first = sync(source([[1]], { getTitle: async (kind, id) => { await gate; return { ...makeTitle(id, { kind }), adult: false }; } }).made);
    await expect.poll(async () => (await runs()).length).toBe(1);
    await expect(sync(source([[2]]).made)).rejects.toThrow(/уже идёт/);
    release();
    await first;
    expect(await total()).toBe(1);
  });

  it("прерванный раньше импорт отмечает как прерванный", async () => {
    await test.db.insert(syncRun).values({ mode: "full", status: "running", saved: 5 });
    await sync(source([[1]]).made);
    const [first, second] = await runs();
    expect(first).toMatchObject({ status: "failed", saved: 5, error: "Импорт был прерван" });
    expect(first.finishedAt).not.toBeNull();
    expect(second).toMatchObject({ status: "ok" });
  });

  it("временные фильмы обновляются без дублей и сохраняют адрес", async () => {
    await saveTitles(test.db, demoTitles, daysAgo(10));
    const before = await test.db.select({ id: title.id, slug: title.slug }).from(title).orderBy(title.id);
    const movies = demoTitles.filter((t) => t.kind === "movie").map((t) => t.tmdbId);
    await sync(source([movies]).made);
    expect(await test.db.select({ id: title.id, slug: title.slug }).from(title).orderBy(title.id)).toEqual(before);
    const updated = await test.db.select({ name: title.name }).from(title).where(eq(title.kind, "movie")).orderBy(title.tmdbId);
    expect(updated.map((row) => row.name)).toEqual(movies.toSorted((a, b) => a - b).map((id) => `Фильм ${id}`));
  });
});

describe("обновление", () => {
  const refresh = (made: CatalogSource) => sync(made, { mode: "refresh" });

  it("берёт стёртое, старое и свежие сериалы, а недавнее не трогает", async () => {
    const past = { releaseDate: "2001-01-01", year: 2001 };
    await saveTitles(test.db, [makeTitle(1, past)], daysAgo(61));
    await saveTitles(test.db, [makeTitle(2, { ...past, ongoing: true }), makeTitle(3, { releaseDate: "2026-11-01" })], daysAgo(8));
    await saveTitles(test.db, [makeTitle(5, { ...past, ongoing: true })], daysAgo(2));
    const { made, getTitle } = source([]);
    await refresh(made);
    expect(getTitle.mock.calls.map(([, id]) => id).toSorted()).toEqual([1, 2, 3]);
  });

  it("добавляет новинки", async () => {
    const listNew = vi.fn<CatalogSource["listNew"]>(async (kind) => ({ ids: kind === "movie" ? [9] : [], received: 1, lastPage: true }));
    await refresh(source([], { listNew }).made);
    expect(listNew).toHaveBeenCalledWith("movie", 1, "2026-08-26");
    expect(await total()).toBe(1);
  });

  it("что не обновилось за 170 дней, стирает, даже если источник недоступен", async () => {
    await saveTitles(test.db, [makeTitle(1)], daysAgo(171));
    await expect(refresh(source([], { getTitle: async () => { throw new Error("TMDB не отвечает"); } }).made)).rejects.toThrow();
    expect(await test.db.select().from(title)).toMatchObject([{ name: null, slug: "film-1-2020" }]);
  });
});
