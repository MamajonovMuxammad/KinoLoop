import { defineConfig, devices } from "@playwright/test";

const port = 3200;

try {
  process.loadEnvFile(".env");
} catch {
  // В CI переменные приходят из окружения.
}
const databaseUrl = new URL(process.env.DATABASE_URL ?? "postgresql://localhost/kinoloop");
databaseUrl.pathname = "/kinoloop_e2e";

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  // Восемь браузеров сразу занимают весь компьютер, и сервер не успевает соединиться с базой.
  workers: 4,
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    {
      name: "phone",
      // Видео для WebKit отдаёт местный сервер, см. tests/support/page.ts. Правила для видео проверяет desktop.
      use: { ...devices["iPhone 14"], viewport: { width: 390, height: 844 }, bypassCSP: true },
    },
  ],
  webServer: {
    command: `npx tsx tests/e2e/prepare-db.ts && npm run build && npx next start --hostname localhost --port ${port}`,
    url: `http://localhost:${port}`,
    env: { DATABASE_URL: databaseUrl.href },
    timeout: 180_000,
    reuseExistingServer: false,
  },
});
