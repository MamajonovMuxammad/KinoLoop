import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { parseEnv } from "@/env";
import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

export function connect(): { db: Database; pool: Pool } {
  const pool = new Pool({
    connectionString: parseEnv(process.env).DATABASE_URL,
    connectionTimeoutMillis: 3000,
  });
  // Без обработчика обрыв простаивающего соединения завершает процесс.
  pool.on("error", (error) => console.error("Соединение с базой прервано:", error.message));
  return { db: drizzle(pool, { schema }), pool };
}

// Хранится в globalThis, чтобы горячая перезагрузка не плодила соединения.
const store = globalThis as typeof globalThis & { kinoloopDb?: Database };

export function getDb(): Database {
  return (store.kinoloopDb ??= connect().db);
}
