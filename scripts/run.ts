/** Общее для команд: читает .env и печатает ошибку одной строкой, без ключей и адресов. */
export function runScript(main: () => Promise<void>): void {
  main().catch((error: unknown) => {
    console.error(explain(error));
    process.exitCode = 1;
  });
}

function explain(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  // У отказа в соединении с базой пустой текст, есть только код.
  const code = (error as NodeJS.ErrnoException).code;
  if (code === "ECONNREFUSED") return "База не отвечает. Запустите Docker Desktop, затем npm run db:up";
  // Drizzle кладёт в текст весь запрос, причина лежит отдельно.
  if (error.cause instanceof Error) return explain(error.cause);
  return error.message || code || error.name;
}

export function loadEnv(): void {
  try {
    process.loadEnvFile(".env");
  } catch {
    // На сервере переменные приходят из окружения, файла .env нет.
  }
}
