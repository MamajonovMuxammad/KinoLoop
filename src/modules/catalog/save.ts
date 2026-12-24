import { and, eq, inArray, sql } from "drizzle-orm";
import type { Database, Transaction } from "@/db/client";
import type { TitleKind } from "@/db/enums";
import { chunks, intArray, overwriteExcept, uniqueBy } from "@/db/helpers";
import { collection, country, credit, episode, genre, season, title, titleCountry, titleGenre } from "@/db/schema";
import { savePeople } from "@/modules/people";
import { normalizeSearch } from "./search-text";
import { makeSlug } from "./slug";
import type { TitleInput } from "./types";

type Saved = { item: TitleInput; titleId: number };

const keyOf = (item: { kind: TitleKind; tmdbId: number }) => `${item.kind}:${item.tmdbId}`;

/** Добавляет или обновляет записи целиком: либо вся пачка, либо ничего. */
export async function saveTitles(db: Database, batch: TitleInput[], fetchedAt = new Date()): Promise<void> {
  const items = uniqueBy(batch, keyOf);
  if (items.length === 0) return;

  await db.transaction(async (tx) => {
    await saveDictionaries(tx, items);
    const people = await savePeople(tx, items.flatMap((item) => item.credits.map((c) => c.person)), fetchedAt);
    const saved = await saveRows(tx, items, fetchedAt);
    await saveLinks(tx, saved, people);
    await saveSeasons(tx, saved);
  });
}

async function saveDictionaries(tx: Transaction, items: TitleInput[]) {
  const genres = uniqueBy(items.flatMap((item) => item.genres), (g) => g.id);
  if (genres.length) {
    await tx.insert(genre).values(genres).onConflictDoUpdate({ target: genre.id, set: overwriteExcept(genre, ["id"]) });
  }
  const countries = uniqueBy(items.flatMap((item) => item.countries), (c) => c.code);
  if (countries.length) {
    await tx.insert(country).values(countries).onConflictDoUpdate({ target: country.code, set: overwriteExcept(country, ["code"]) });
  }
  const collections = uniqueBy(items.flatMap((item) => item.collection ?? []), (c) => c.id);
  if (collections.length) {
    await tx.insert(collection).values(collections).onConflictDoUpdate({ target: collection.id, set: overwriteExcept(collection, ["id"]) });
  }
}

async function saveRows(tx: Transaction, items: TitleInput[], fetchedAt: Date): Promise<Saved[]> {
  const known = await tx
    .select({ kind: title.kind, tmdbId: title.tmdbId, slug: title.slug })
    .from(title)
    .where(inArray(title.tmdbId, items.map((item) => item.tmdbId)));
  const slugs = new Map(known.map((row) => [keyOf(row), row.slug]));

  const newItems = items.filter((item) => !slugs.has(keyOf(item)));
  const wanted = newItems.flatMap((item) => {
    const slug = makeSlug(item, new Set());
    return [slug, `${slug}-${item.tmdbId}`];
  });
  const taken = new Set(
    wanted.length ? (await tx.select({ slug: title.slug }).from(title).where(inArray(title.slug, wanted))).map((r) => r.slug) : [],
  );
  for (const item of newItems) {
    const slug = makeSlug(item, taken);
    taken.add(slug);
    slugs.set(keyOf(item), slug);
  }

  const rows = await tx
    .insert(title)
    .values(
      items.map((item) => ({
        slug: slugs.get(keyOf(item))!,
        kind: item.kind, tmdbId: item.tmdbId, name: item.name, originalName: item.originalName,
        searchText: normalizeSearch(uniqueBy([item.name, item.originalName], (n) => n).join(" ")),
        overview: item.overview, releaseDate: item.releaseDate, year: item.year, minutes: item.minutes, ongoing: item.ongoing,
        ageLabel: item.ageLabel, ageCountry: item.ageCountry, ageMin: item.ageMin,
        rating: item.rating, votes: item.votes, popularity: item.popularity,
        posterPath: item.posterPath, backdropPath: item.backdropPath, stills: item.stills, trailerKey: item.trailerKey,
        similarTmdbIds: item.similarTmdbIds, collectionId: item.collection?.id ?? null, fetchedAt,
      })),
    )
    .onConflictDoUpdate({
      target: [title.kind, title.tmdbId],
      set: overwriteExcept(title, ["id", "slug", "kind", "tmdbId", "createdAt"]),
    })
    .returning({ id: title.id, kind: title.kind, tmdbId: title.tmdbId });
  const ids = new Map(rows.map((row) => [keyOf(row), row.id]));
  return items.map((item) => ({ item, titleId: ids.get(keyOf(item))! }));
}

async function saveLinks(tx: Transaction, saved: Saved[], people: Map<number, number>) {
  const titleIds = saved.map((s) => s.titleId);
  await tx.delete(titleGenre).where(inArray(titleGenre.titleId, titleIds));
  await tx.delete(titleCountry).where(inArray(titleCountry.titleId, titleIds));
  await tx.delete(credit).where(inArray(credit.titleId, titleIds));

  const genres = saved.flatMap(({ item, titleId }) => uniqueBy(item.genres, (g) => g.id).map((g) => ({ titleId, genreId: g.id })));
  if (genres.length) await tx.insert(titleGenre).values(genres);
  const countries = saved.flatMap(({ item, titleId }) => uniqueBy(item.countries, (c) => c.code).map((c) => ({ titleId, countryCode: c.code })));
  if (countries.length) await tx.insert(titleCountry).values(countries);
  const credits = saved.flatMap(({ item, titleId }) =>
    uniqueBy(item.credits, (c) => `${c.person.tmdbId}:${c.role}`).map((c) => ({
      titleId, personId: people.get(c.person.tmdbId)!, role: c.role, character: c.character, position: c.position,
    })),
  );
  for (const part of chunks(credits)) await tx.insert(credit).values(part);
}

async function saveSeasons(tx: Transaction, saved: Saved[]) {
  const titleIds = saved.map((s) => s.titleId);
  const seasons = saved.flatMap(({ item, titleId }) => uniqueBy(item.seasons, (s) => s.number).map((s) => ({ ...s, titleId })));
  const seasonIds = new Map<string, number>();
  for (const part of chunks(seasons)) {
    const rows = await tx
      .insert(season)
      .values(part.map((s) => ({ titleId: s.titleId, number: s.number, name: s.name, airDate: s.airDate, posterPath: s.posterPath })))
      .onConflictDoUpdate({ target: [season.titleId, season.number], set: overwriteExcept(season, ["id", "titleId", "number"]) })
      .returning({ id: season.id, titleId: season.titleId, number: season.number });
    for (const row of rows) seasonIds.set(`${row.titleId}:${row.number}`, row.id);
  }

  const episodes = seasons.flatMap((s) =>
    uniqueBy(s.episodes, (e) => e.number).map((e) => ({ ...e, seasonId: seasonIds.get(`${s.titleId}:${s.number}`)! })),
  );
  const kept: number[] = [];
  for (const part of chunks(episodes)) {
    const rows = await tx
      .insert(episode)
      .values(part)
      .onConflictDoUpdate({ target: [episode.seasonId, episode.number], set: overwriteExcept(episode, ["id", "seasonId", "number"]) })
      .returning({ id: episode.id });
    kept.push(...rows.map((row) => row.id));
  }
  await dropMissing(tx, titleIds, [...seasonIds.values()], kept);
}

/** Чего у источника больше нет, удаляем. Если к серии привязано видео, оставляем её без данных источника. */
async function dropMissing(tx: Transaction, titleIds: number[], seasonIds: number[], episodeIds: number[]) {
  await tx.execute(sql`
    delete from episode e using season s
    where e.season_id = s.id and s.title_id = any(${intArray(titleIds)}) and e.id <> all(${intArray(episodeIds)})
      and not exists (select 1 from video_source v where v.episode_id = e.id)`);
  await tx.execute(sql`
    update episode e set name = null, overview = null, air_date = null, minutes = null, still_path = null
    from season s
    where e.season_id = s.id and s.title_id = any(${intArray(titleIds)}) and e.id <> all(${intArray(episodeIds)})`);
  await tx.execute(sql`
    delete from season s
    where s.title_id = any(${intArray(titleIds)}) and s.id <> all(${intArray(seasonIds)})
      and not exists (select 1 from episode e where e.season_id = s.id)`);
  await tx.execute(sql`
    update season set name = null, air_date = null, poster_path = null
    where title_id = any(${intArray(titleIds)}) and id <> all(${intArray(seasonIds)})`);
}

/** Убирает записи, которые показывать нельзя. */
export async function removeTitles(db: Database, kind: TitleKind, tmdbIds: number[]): Promise<void> {
  if (tmdbIds.length) await db.delete(title).where(and(eq(title.kind, kind), inArray(title.tmdbId, tmdbIds)));
}
