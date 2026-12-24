import { describe, expect, it } from "vitest";
import { parseEnv } from "./env";

const url = "postgresql://user:secret@localhost:5434/kinoloop";

describe("parseEnv", () => {
  it("принимает адрес PostgreSQL", () => {
    expect(parseEnv({ DATABASE_URL: url })).toEqual({ DATABASE_URL: url });
  });

  it("называет переменную, которой не хватает", () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/);
  });

  it("отклоняет чужой протокол и не раскрывает значение", () => {
    const attempt = () => parseEnv({ DATABASE_URL: "mysql://user:secret@localhost/db" });
    expect(attempt).toThrow(/DATABASE_URL/);
    expect(attempt).not.toThrow(/secret/);
  });
});
