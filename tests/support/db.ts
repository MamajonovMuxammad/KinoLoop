import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client, Pool } from "pg";
import { parseEnv } from "@/env";
import * as schema from "@/db/schema";

/** Отдельная база, создаётся заново. Рабочие данные тесты не трогают. */
export async function createTestDb(name: "kinoloop_test" | "kinoloop_e2e" = "kinoloop_test") {
  const url = new URL(parseEnv(process.env).DATABASE_URL);
  // Создать базу можно только из другой базы, postgres есть всегда.
  url.pathname = "/postgres";
  const admin = new Client({ connectionString: url.href });
  await admin.connect();
  await admin.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
  await admin.query(`CREATE DATABASE ${name}`);
  await admin.end();

  url.pathname = `/${name}`;
  const pool = new Pool({ connectionString: url.href });
  const db = drizzle(pool, { schema });
  await migrate(db, { migrationsFolder: "src/db/migrations" });
  return { db, pool };
}
