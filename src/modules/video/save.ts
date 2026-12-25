import { and, eq } from "drizzle-orm";
import type { Database } from "@/db/client";
import type { TitleKind, VideoKind } from "@/db/enums";
import { episode, season, title, videoSource, type Subtitle } from "@/db/schema";
import type { EpisodeRef } from "./episode-code";
import { isAllowedVideo } from "./hosts";

export type VideoFile = {
  kind: VideoKind;
  url: string;
  /** Озвучка. Файлы с одной озвучкой и разной высотой кадра считаются одним видео в нескольких качествах. */
  label?: string;
  height?: number;
  /** Файлы субтитров лежат у нас, в public/subtitles. */
  subtitles?: Subtitle[];
  /** Начало и конец заставки в секундах. */
  intro?: [start: number, end: number];
  isTest?: boolean;
  /** Основание для показа и автор. */
  license: string;
  licenseUrl: string;
};

/** Видео фильма или одной серии. */
export type VideoInput = { kind: TitleKind; tmdbId: number; episode?: EpisodeRef; sources: VideoFile[] };

function check({ kind, url, license, licenseUrl, subtitles = [] }: VideoFile) {
  const wrong = (reason: string) => new Error(`Видео не сохранено (video ${url}): ${reason}`);
  if (!license.trim()) throw wrong("не указано основание для показа");
  if (URL.parse(licenseUrl)?.protocol !== "https:") throw wrong("нет ссылки на лицензию");
  if (!isAllowedVideo(kind, url)) throw wrong("адреса нет в списке разрешённых");
  if (!subtitles.every((item) => item.url.startsWith("/subtitles/"))) throw wrong("субтитры должны лежать в public/subtitles");
}

/** Приводит базу к списку: чего в нём нет, удаляется. Либо весь список, либо ничего. */
export async function replaceVideos(db: Database, items: VideoInput[]): Promise<{ saved: number; missing: VideoInput[] }> {
  items.flatMap((item) => item.sources).forEach(check);

  return db.transaction(async (tx) => {
    await tx.delete(videoSource);
    const missing: VideoInput[] = [];
    for (const item of items) {
      const isTitle = and(eq(title.kind, item.kind), eq(title.tmdbId, item.tmdbId));
      const [target] = item.episode
        ? await tx
            .select({ episodeId: episode.id })
            .from(episode)
            .innerJoin(season, eq(season.id, episode.seasonId))
            .innerJoin(title, eq(title.id, season.titleId))
            .where(and(isTitle, eq(season.number, item.episode.season), eq(episode.number, item.episode.number)))
        : await tx.select({ titleId: title.id }).from(title).where(isTitle);
      if (!target) {
        missing.push(item);
        continue;
      }
      await tx.insert(videoSource).values(
        item.sources.map(({ intro, ...source }, position) => ({ ...target, ...source, introStart: intro?.[0], introEnd: intro?.[1], position })),
      );
    }
    return { saved: items.length - missing.length, missing };
  });
}
