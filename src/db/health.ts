import { sql } from "drizzle-orm";
import type { Database } from "./client";

/** Отвечает ли база. Причину сбоя пишет в журнал сервера, без адреса и пароля. */
export async function isDatabaseAlive(db: Database): Promise<boolean> {
  try {
    await db.execute(sql`select 1`);
    return true;
  } catch (error) {
    const reason = error instanceof Error && error.cause instanceof Error ? error.cause : error;
    console.error("База недоступна:", reason instanceof Error ? reason.message : "неизвестная ошибка");
    return false;
  }
}
