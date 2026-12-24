import { defineConfig } from "drizzle-kit";
import { parseEnv } from "./src/env";

try {
  process.loadEnvFile(".env");
} catch {
  // На сервере переменные приходят из окружения, файла .env нет.
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./src/db/migrations",
  dbCredentials: { url: parseEnv(process.env).DATABASE_URL },
});
