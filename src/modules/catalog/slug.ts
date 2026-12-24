import { slugify } from "@/db/slugify";
import type { TitleInput } from "./types";

export { slugify };

/** Адрес страницы. Задаётся один раз, при обновлении не меняется. */
export function makeSlug(
  title: Pick<TitleInput, "kind" | "tmdbId" | "name" | "originalName" | "year">,
  taken: ReadonlySet<string>,
): string {
  const words = slugify(title.name) || slugify(title.originalName);
  if (!words) return `${title.kind}-${title.tmdbId}`;
  const short = title.year ? `${words}-${title.year}` : words;
  if (!taken.has(short)) return short;
  const numbered = `${short}-${title.tmdbId}`;
  return taken.has(numbered) ? `${short}-${title.kind}-${title.tmdbId}` : numbered;
}
