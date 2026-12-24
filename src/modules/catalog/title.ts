import { and, asc, eq, ne, sql } from "drizzle-orm";
import type { Database } from "@/db/client";
import { intArray } from "@/db/helpers";
import { episode, season, title } from "@/db/schema";
import { card, isShown } from "./card";
import { EPISODES_PER_PART, type SeasonSummary } from "./describe";

/** Данные страницы фильма или сериала. null: такой страницы нет. */
export async function getTitle(db: Database, slug: string) {
  // Других знаков в наших адресах не бывает, а на некоторых база отвечает ошибкой.
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const [row] = await db
    .select({
      ...card,
      originalName: sql<string>`${title.originalName}`,
      overview: title.overview,
      releaseDate: title.releaseDate,
      minutes: title.minutes,
      ongoing: title.ongoing,
      ageLabel: title.ageLabel,
      ageCountry: title.ageCountry,
      rating: title.rating,
      votes: title.votes,
      backdropPath: title.backdropPath,
      stills: title.stills,
      trailerKey: title.trailerKey,
      similarTmdbIds: title.similarTmdbIds,
      collectionId: title.collectionId,
      genres: sql<string[]>`array(
        select g.name from title_genre tg join genre g on g.id = tg.genre_id where tg.title_id = title.id order by g.name)`,
      countries: sql<string[]>`array(
        select c.name from title_country tc join country c on c.code = tc.country_code where tc.title_id = title.id order by c.name)`,
      seasons: sql<SeasonSummary[]>`coalesce((
        select json_agg(json_build_object('number', n.number, 'episodes', n.episodes) order by n.number)
        from (select s.number, count(*) episodes from season s join episode e on e.season_id = s.id where s.title_id = title.id group by s.id) n
      ), '[]')`,
      hasVideo: sql<boolean>`exists (
        select 1 from video_source v left join episode e on e.id = v.episode_id left join season s on s.id = e.season_id
        where v.title_id = title.id or s.title_id = title.id)`,
    })
    .from(title)
    .where(and(eq(title.slug, slug), isShown));
  return row ?? null;
}

export type TitlePage = NonNullable<Awaited<ReturnType<typeof getTitle>>>;

export async function getEpisodes(db: Database, titleId: number, seasonNumber: number, part: number) {
  return db
    .select({ id: episode.id, number: episode.number, name: episode.name, airDate: episode.airDate, minutes: episode.minutes, stillPath: episode.stillPath })
    .from(episode)
    .innerJoin(season, eq(season.id, episode.seasonId))
    .where(and(eq(season.titleId, titleId), eq(season.number, seasonNumber)))
    .orderBy(asc(episode.number))
    .limit(EPISODES_PER_PART)
    .offset((part - 1) * EPISODES_PER_PART);
}

/** Другие части серии по порядку выхода и похожие, которые есть в базе. */
export async function getRelated(
  db: Database,
  { id, kind, collectionId, similarTmdbIds }: Pick<TitlePage, "id" | "kind" | "collectionId" | "similarTmdbIds">,
) {
  const similarIds = intArray(similarTmdbIds);
  const [parts, similar] = await Promise.all([
    collectionId === null
      ? []
      : db
          .select(card)
          .from(title)
          .where(and(isShown, eq(title.collectionId, collectionId), ne(title.id, id)))
          .orderBy(sql`${title.releaseDate} asc nulls last`, asc(title.id)),
    db
      .select(card)
      .from(title)
      .where(and(isShown, eq(title.kind, kind), ne(title.id, id), sql`${title.tmdbId} = any(${similarIds})`))
      .orderBy(sql`array_position(${similarIds}, ${title.tmdbId})`),
  ]);
  const partIds = new Set(parts.map((part) => part.id));
  return { parts, similar: similar.filter((item) => !partIds.has(item.id)) };
}
