/** Исчезнувшие страны и коды, которые использует только TMDB. */
const SPECIAL: Record<string, string> = {
  SU: "СССР", XC: "Чехословакия", CS: "Чехословакия", YU: "Югославия", XG: "ГДР", DD: "ГДР", XI: "Северная Ирландия",
};
const names = new Intl.DisplayNames("ru", { type: "region", fallback: "none" });

export function toCountries(codes: string[]): { code: string; name: string }[] {
  return [...new Set(codes)].flatMap((code) => {
    if (!/^[A-Z]{2}$/.test(code)) return [];
    const name = SPECIAL[code] ?? names.of(code);
    return name ? [{ code, name }] : [];
  });
}
