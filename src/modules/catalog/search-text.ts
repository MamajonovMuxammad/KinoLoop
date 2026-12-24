/** Приводит запрос и названия к одному виду: регистр, «ё» и знаки не важны. */
export function normalizeSearch(text: string): string {
  return text
    .toLowerCase()
    .replaceAll("ё", "е")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
