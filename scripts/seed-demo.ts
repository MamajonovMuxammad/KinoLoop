import { eq } from "drizzle-orm";
import { connect } from "@/db/client";
import { syncRun } from "@/db/schema";
import { saveTitles } from "@/modules/catalog";
import { demoTitles } from "./demo-data";
import { loadEnv, runScript } from "./run";

runScript(async () => {
  loadEnv();
  const { db, pool } = connect();
  try {
    const [real] = await db.select({ id: syncRun.id }).from(syncRun).where(eq(syncRun.status, "ok")).limit(1);
    if (real) throw new Error("В базе уже настоящий каталог, временные записи не нужны");
    // Дата в прошлом, чтобы первый же импорт заменил эти записи настоящими.
    await saveTitles(db, demoTitles, new Date(Date.now() - 30 * 86_400_000));
    console.log(`Временных записей: ${demoTitles.length}`);
  } finally {
    await pool.end();
  }
});
