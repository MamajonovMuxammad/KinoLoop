import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { isDatabaseAlive } from "@/db/health";
import * as schema from "@/db/schema";
import { createTestDb } from "../support/db";

let test: Awaited<ReturnType<typeof createTestDb>>;

beforeAll(async () => {
  test = await createTestDb();
});
afterAll(() => test?.pool.end());

describe("база", () => {
  it("живая база отвечает", async () => {
    expect(await isDatabaseAlive(test.db)).toBe(true);
  });

  it("недоступная база даёт false, а не исключение", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const pool = new Pool({ connectionString: "postgresql://user:secret@127.0.0.1:1/none", connectionTimeoutMillis: 1000 });
    expect(await isDatabaseAlive(drizzle(pool, { schema }))).toBe(false);
    expect(JSON.stringify(log.mock.calls)).not.toContain("secret");
    log.mockRestore();
    await pool.end();
  });

  it("умеет искать по-русски с опечатками", async () => {
    const { rows } = await test.pool.query("select similarity('сталкер', 'сталкир') as value");
    expect(rows[0].value).toBeGreaterThan(0.4);
  });

  it("сортирует «ё» рядом с «е»", async () => {
    const { rows } = await test.pool.query(
      "select name from (values ('Жизнь'), ('Ёлки'), ('Ася'), ('Егерь')) as t(name) order by name",
    );
    expect(rows.map((row) => row.name)).toEqual(["Ася", "Егерь", "Ёлки", "Жизнь"]);
  });
});
