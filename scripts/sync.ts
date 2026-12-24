import { parseArgs } from "node:util";
import { connect } from "@/db/client";
import { createTmdbSource, runSync } from "@/modules/sync";
import { loadEnv, runScript } from "./run";

function toCount(name: string, value: string): number {
  const count = Number(value);
  if (!Number.isInteger(count) || count < 0) throw new Error(`--${name} должен быть целым числом`);
  return count;
}

runScript(async () => {
  loadEnv();
  const { values } = parseArgs({
    options: {
      refresh: { type: "boolean", default: false },
      force: { type: "boolean", default: false },
      movies: { type: "string", default: "5000" },
      tv: { type: "string", default: "1500" },
    },
  });
  const token = process.env.TMDB_ACCESS_TOKEN?.trim();
  if (!token) throw new Error("Впишите ключ TMDB в файл .env: TMDB_ACCESS_TOKEN");

  const { db, pool } = connect();
  let shownAt = 0;
  try {
    const { saved, skipped, ready } = await runSync({
      db, pool, source: createTmdbSource({ token }), mode: values.refresh ? "refresh" : "full", force: values.force,
      targets: { movie: toCount("movies", values.movies), tv: toCount("tv", values.tv) },
      onProgress: (p) => {
        if (p.saved - shownAt < 200) return;
        shownAt = p.saved;
        console.log(`Сохранено ${p.saved}, уже было ${p.ready}, пропущено ${p.skipped}`);
      },
    });
    console.log(`Готово. Сохранено ${saved}, уже было ${ready}, пропущено ${skipped}`);
  } finally {
    await pool.end();
  }
});
