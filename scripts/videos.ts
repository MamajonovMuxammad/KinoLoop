import { parseArgs } from "node:util";
import { connect, type Database } from "@/db/client";
import type { TitleKind } from "@/db/enums";
import { findFetched, saveTitles } from "@/modules/catalog";
import { createTmdbSource, withSyncLock } from "@/modules/sync";
import { replaceVideos, type VideoInput } from "@/modules/video";
import { loadEnv, runScript } from "./run";
import { legalVideos, testVideos } from "./video-list";

/** Некоторых фильмов со свободной лицензией нет среди популярных, поэтому общий импорт их не привёз. */
async function addTitles(db: Database, items: VideoInput[]) {
  const absent: { kind: TitleKind; tmdbId: number }[] = [];
  for (const { kind, tmdbId } of items) {
    if ((await findFetched(db, kind, [tmdbId], new Date(0))).size === 0) absent.push({ kind, tmdbId });
  }
  if (absent.length === 0) return;
  const token = process.env.TMDB_ACCESS_TOKEN?.trim();
  if (!token) throw new Error("Части фильмов ещё нет в каталоге. Впишите ключ TMDB в файл .env: TMDB_ACCESS_TOKEN");
  const source = createTmdbSource({ token });
  for (const { kind, tmdbId } of absent) {
    const found = await source.getTitle(kind, tmdbId);
    if (!found || found.adult) continue;
    await saveTitles(db, [found]);
    console.log(`Добавлено в каталог: ${found.name}`);
  }
}

runScript(async () => {
  loadEnv();
  const { values } = parseArgs({ options: { test: { type: "boolean", default: false } } });
  const videos = values.test ? [...legalVideos, ...testVideos] : legalVideos;
  const { db, pool } = connect();
  try {
    await withSyncLock(pool, async () => {
      await addTitles(db, videos);
      const { saved, missing } = await replaceVideos(db, videos);
      for (const { kind, tmdbId } of missing) console.log(`Нет в каталоге, видео пропущено: ${kind} ${tmdbId}`);
      console.log(`Готово. Фильмов и серий с видео: ${saved}`);
    });
  } finally {
    await pool.end();
  }
});
