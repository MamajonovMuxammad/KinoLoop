import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const resolve = { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } };

export default defineConfig({
  test: {
    projects: [
      { resolve, test: { name: "unit", include: ["src/**/*.test.ts"] } },
      {
        resolve,
        // Одна тестовая база на все файлы, поэтому по очереди.
        test: { name: "db", include: ["tests/db/**/*.test.ts"], setupFiles: ["tests/db/env.ts"], fileParallelism: false },
      },
    ],
  },
});
