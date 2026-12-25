import { and, asc, eq, isNotNull, or } from "drizzle-orm";
import type { Database } from "@/db/client";
import { episode, season, title, videoSource } from "@/db/schema";
import { episodeName } from "@/modules/catalog";
import { episodeCode, type EpisodeRef } from "./episode-code";

const videoColumns = {
  id: videoSource.id,
  kind: videoSource.kind,
  url: videoSource.url,
  label: videoSource.label,
  height: videoSource.height,
  subtitles: videoSource.subtitles,
  introStart: videoSource.introStart,
  introEnd: videoSource.introEnd,
  isTest: videoSource.isTest,
  license: videoSource.license,
  licenseUrl: videoSource.licenseUrl,
};

const videosOf = (db: Database, target: { titleId: number } | { episodeId: number }) =>
  db
    .select(videoColumns)
    .from(videoSource)
    .where("titleId" in target ? eq(videoSource.titleId, target.titleId) : eq(videoSource.episodeId, target.episodeId))
    .orderBy(asc(videoSource.position), asc(videoSource.id));

export type Video = Awaited<ReturnType<typeof videosOf>>[number];
export type PlayableEpisode = EpisodeRef & { code: string; name: string };

export type Watch = Pick<typeof title.$inferSelect, "id" | "slug" | "kind" | "backdropPath"> & {
  name: string;
  episode: PlayableEpisode | null;
  episodes: PlayableEpisode[];
  videos: Video[];
};

/** Всё для плеера. null: такого фильма или серии с видео нет. У сериала без номера серии видео пустые, а список серий есть. */
export async function getWatch(db: Database, slug: string, ref: EpisodeRef | null): Promise<Watch | null> {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const [found] = await db
    .select({ id: title.id, slug: title.slug, kind: title.kind, name: title.name, backdropPath: title.backdropPath })
    .from(title)
    .where(and(eq(title.slug, slug), isNotNull(title.fetchedAt)));
  if (!found) return null;
  const watched = { ...found, name: found.name ?? "" };

  if (watched.kind === "movie") {
    return ref ? null : { ...watched, episode: null, episodes: [], videos: await videosOf(db, { titleId: watched.id }) };
  }

  const rows = await db
    .selectDistinct({ id: episode.id, season: season.number, number: episode.number, name: episode.name })
    .from(videoSource)
    .innerJoin(episode, eq(episode.id, videoSource.episodeId))
    .innerJoin(season, eq(season.id, episode.seasonId))
    .where(eq(season.titleId, watched.id))
    .orderBy(asc(season.number), asc(episode.number));
  const episodes = rows.map(({ season, number, name }): PlayableEpisode => ({
    code: episodeCode({ season, number }), season, number, name: episodeName(number, name),
  }));
  if (!ref) return { ...watched, episode: null, episodes, videos: [] };

  const index = episodes.findIndex((item) => item.code === episodeCode(ref));
  if (index < 0) return null;
  return { ...watched, episode: episodes[index], episodes, videos: await videosOf(db, { episodeId: rows[index].id }) };
}

/** Есть ли что смотреть, какие серии и на каком основании. */
export async function getTitleVideo(db: Database, titleId: number) {
  const rows = await db
    .select({ season: season.number, number: episode.number, text: videoSource.license, url: videoSource.licenseUrl, isTest: videoSource.isTest })
    .from(videoSource)
    .leftJoin(episode, eq(episode.id, videoSource.episodeId))
    .leftJoin(season, eq(season.id, episode.seasonId))
    .where(or(eq(videoSource.titleId, titleId), eq(season.titleId, titleId)))
    .orderBy(asc(season.number), asc(episode.number), asc(videoSource.position));
  const codes = rows.flatMap(({ season, number }) => (season === null || number === null ? [] : episodeCode({ season, number })));
  return {
    available: rows.length > 0,
    isTest: rows.some((row) => row.isTest),
    episodes: [...new Set(codes)],
    licenses: [...new Map(rows.map(({ text, url }) => [`${text} ${url}`, { text, url }])).values()],
  };
}
