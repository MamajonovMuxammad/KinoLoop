/** Первые буквы двух первых слов имени, вместо отсутствующего фото. */
export function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((word) => [...word][0] ?? "").join("").toUpperCase();
}
