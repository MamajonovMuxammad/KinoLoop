try {
  process.loadEnvFile(".env");
} catch {
  // В CI переменные приходят из окружения.
}
