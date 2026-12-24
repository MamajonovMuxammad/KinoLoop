import { and, eq, gte, inArray, lt, sql } from "drizzle-orm";
import type { Database } from "@/db/client";
import type { TitleKind } from "@/db/enums";
import { intArray } from "@/db/helpers";
import { title } from "@/db/schema";

/** Сколько самых популярных обновляем чаще остальных. */
const POPULAR_COUNT = 500;

/** Кого пора обновить: стёртые, старше `usual`, а популярные, свежие и выходящие старше `frequent`. */
export async function findDue(
  db: Database,
  { usual, frequent, recentSince }: { usual: Date; frequent: Date; recentSince: string },
): Promise<{ kind: TitleKind; tmdbId: number }[]> {
  return db
    .select({ kind: title.kind, tmdbId: title.tmdbId })
    .from(title)
    .where(sql`
      ${title.fetchedAt} is null or ${title.fetchedAt} < ${usual.toISOString()}
      or (${title.fetchedAt} < ${frequent.toISOString()} and (
        ${title.ongoing} or ${title.releaseDate} >= ${recentSince}
        or ${title.id} in (select id from title order by popularity desc limit ${POPULAR_COUNT})
      ))`)
    // Сначала то, что ближе всего к сроку удаления.
    .orderBy(sql`${title.fetchedAt} asc nulls last`, title.id);
}

/** Какие из этих записей уже получены после указанного времени. */
export async function findFetched(db: Database, kind: TitleKind, tmdbIds: number[], since: Date): Promise<Set<number>> {
  if (!tmdbIds.length) return new Set();
  const rows = await db
    .select({ tmdbId: title.tmdbId })
    .from(title)
    .where(and(eq(title.kind, kind), inArray(title.tmdbId, tmdbIds), gte(title.fetchedAt, since)));
  return new Set(rows.map((row) => row.tmdbId));
}

/**
 * Стирает всё, что получено из TMDB раньше указанного времени: этого требуют их условия.
 * Остаются id, адрес, номер источника, строки серий и видео.
 */
export async function purgeStale(db: Database, before: Date): Promise<number> {
  return db.transaction(async (tx) => {
    const rows = await tx
      .update(title)
      .set({
        name: null, originalName: null, searchText: "", overview: null, releaseDate: null, year: null, minutes: null,
        ongoing: false, ageLabel: null, ageCountry: null, ageMin: null, rating: null, votes: 0, popularity: 0,
        posterPath: null, backdropPath: null, stills: [], trailerKey: null, similarTmdbIds: [], collectionId: null, fetchedAt: null,
      })
      .where(lt(title.fetchedAt, before))
      .returning({ id: title.id });
    const ids = intArray(rows.map((row) => row.id));
    await tx.execute(sql`delete from title_genre where title_id = any(${ids})`);
    await tx.execute(sql`delete from title_country where title_id = any(${ids})`);
    await tx.execute(sql`delete from credit where title_id = any(${ids})`);
    await tx.execute(sql`
      update episode e set name = null, overview = null, air_date = null, minutes = null, still_path = null
      from season s where e.season_id = s.id and s.title_id = any(${ids})`);
    await tx.execute(sql`update season set name = null, air_date = null, poster_path = null where title_id = any(${ids})`);
    await tx.execute(sql`delete from person where fetched_at < ${before.toISOString()} or not exists (select 1 from credit where person_id = person.id)`);
    await tx.execute(sql`delete from collection where not exists (select 1 from title where collection_id = collection.id)`);
    return rows.length;
  });
}
