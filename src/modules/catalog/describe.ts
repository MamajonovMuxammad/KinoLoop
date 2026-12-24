const NBSP = "\u00a0";
/** Столько серий показываем за раз: бывают сезоны на несколько тысяч. */
export const EPISODES_PER_PART = 100;

export type SeasonSummary = { number: number; episodes: number };
type Param = string | string[] | undefined;

export function plural(n: number, [one, few, many]: [string, string, string]): string {
  const rule = new Intl.PluralRules("ru").select(n);
  return rule === "one" ? one : rule === "few" ? few : many;
}

export function formatMinutes(minutes: number | null): string | null {
  if (!minutes) return null;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours} ч`, rest && `${rest} мин`].filter(Boolean).join(" ").replaceAll(" ", NBSP);
}

export function formatRating(rating: number | null, votes: number): string | null {
  if (!rating || !votes) return null;
  return `${rating.toFixed(1).replace(".", ",")}${NBSP}на${NBSP}TMDB`;
}

const countryNames: Record<string, string> = { US: "США", DE: "Германия", GB: "Великобритания" };

/** Российский рейтинг как есть, у чужого пишем страну. */
export function formatAge(label: string | null, country: string | null): string {
  if (!label) return "Возраст не указан";
  if (!country || country === "RU") return label;
  return `${label}${NBSP}(${countryNames[country] ?? country})`;
}

export function formatDate(date: string): string {
  const text = new Date(`${date}T00:00:00Z`).toLocaleDateString("ru", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return text.replace(/\s*г\.$/, "");
}

/** «Боевик, драма, фантастика» */
export function formatGenres(genres: string[]): string {
  return genres.map((name, i) => (i === 0 ? name : name[0].toLowerCase() + name.slice(1))).join(", ");
}

export function episodeName(number: number, name: string | null): string {
  if (!name || /^(эпизод|серия|episode) \d+$/i.test(name)) return `Серия ${number}`;
  return `${number}. ${name}`;
}

/** Сезон из адреса, а если такого нет, первый. */
export function pickSeason(seasons: SeasonSummary[], param: Param): SeasonSummary | null {
  return seasons.find((season) => String(season.number) === param) ?? seasons[0] ?? null;
}

export const episodeParts = (episodes: number) => Math.max(1, Math.ceil(episodes / EPISODES_PER_PART));

export function pickPart(episodes: number, param: Param): number {
  const part = Number(param);
  return Number.isInteger(part) && part >= 1 && part <= episodeParts(episodes) ? part : 1;
}
