import { connect } from "@/db/client";
import { purgeStale } from "@/modules/catalog";
import { withSyncLock } from "@/modules/sync";
import { loadEnv, runScript } from "./run";

/** Стирает всё, что получено из TMDB. Нужно, если перестанем ими пользоваться. */
runScript(async () => {
  loadEnv();
  if (!process.argv.includes("--yes")) {
    throw new Error("Команда сотрёт весь каталог. Если вы уверены: npm run sync:purge -- --yes");
  }
  const { db, pool } = connect();
  try {
    const count = await withSyncLock(pool, () => purgeStale(db, new Date(Date.now() + 60_000)));
    console.log(`Стёрто записей: ${count}. Адреса и видео сохранены`);
  } finally {
    await pool.end();
  }
});
