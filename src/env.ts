import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
});

export type Env = z.infer<typeof schema>;

export function parseEnv(input: Record<string, string | undefined>): Env {
  const result = schema.safeParse(input);
  if (result.success) return result.data;

  // Только имена: значения могут содержать пароли.
  const names = [...new Set(result.error.issues.map((issue) => issue.path.join(".")))];
  throw new Error(`Проверьте переменные окружения (.env): ${names.join(", ")}`);
}

/** Адрес сайта для поисковиков и ссылок в соцсетях. До публикации это локальный адрес. */
export const siteUrl = new URL(process.env.SITE_URL || "http://localhost:3002").origin;
