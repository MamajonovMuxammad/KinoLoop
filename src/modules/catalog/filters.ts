import { z } from "zod";
import { titleKinds, type TitleKind } from "@/db/enums";

export const sorts = ["popular", "rating", "new"] as const;
export const ratings = [9, 8, 7, 6, 5];
export const ages = [0, 6, 12, 16];
/** Страницы накапливаются: 30 штук это 720 карточек, дальше страница становится слишком тяжёлой. */
export const MAX_PAGE = 30;

export type CatalogFilters = {
  q: string;
  kind: TitleKind | null;
  /** Адресные имена жанров. */
  genres: string[];
  /** Код страны. */
  country: string | null;
  year: number | null;
  /** Оценка не ниже. */
  rating: number | null;
  /** Возраст не выше. */
  age: number | null;
  /** Только то, что можно посмотреть у нас. */
  video: boolean;
  sort: (typeof sorts)[number];
  page: number;
};

export type FilterNames = {
  genres: { slug: string; name: string }[];
  countries: { code: string; name: string }[];
};

export const defaultFilters: CatalogFilters = {
  q: "", kind: null, genres: [], country: null, year: null, rating: null, age: null, video: false, sort: "popular", page: 1,
};

export const kindLabels: Record<TitleKind, string> = { movie: "Фильмы", tv: "Сериалы" };
export const sortLabels: Record<CatalogFilters["sort"], string> = { popular: "Популярные", rating: "По оценке", new: "Новые" };
export const ratingLabel = (rating: number) => `Оценка от ${rating}`;
export const ageLabel = (age: number) => `До ${age}+`;

const MAX_GENRES = 10;
const digits = z.string().regex(/^\d{1,5}$/).transform(Number);
const oneOf = (allowed: number[]) => digits.refine((value) => allowed.includes(value)).nullable().catch(null);

const schema = z.object({
  q: z.string().transform((value) => value.trim().slice(0, 80)).catch(""),
  kind: z.enum(titleKinds).nullable().catch(null),
  genre: z
    .string()
    .transform((value) => [...new Set(value.split(","))].filter((slug) => /^[a-z0-9-]{1,40}$/.test(slug)).slice(0, MAX_GENRES))
    .catch([]),
  country: z.string().regex(/^[A-Z]{2}$/).nullable().catch(null),
  year: digits.pipe(z.number().min(1870).max(2100)).nullable().catch(null),
  rating: oneOf(ratings),
  age: oneOf(ages),
  video: z.literal("1").transform(() => true).catch(false),
  sort: z.enum(sorts).catch("popular"),
  page: digits.pipe(z.number().min(1).max(MAX_PAGE)).catch(1),
});

/** Адрес может прийти любым: непонятные значения отбрасываем, а не показываем ошибку. */
export function parseFilters(params: Record<string, string | string[] | undefined>): CatalogFilters {
  const first = Object.fromEntries(
    Object.entries(params).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]),
  );
  const { genre, ...rest } = schema.parse(first);
  return { ...rest, genres: genre };
}

export function catalogHref(filters: CatalogFilters): string {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.kind) params.set("kind", filters.kind);
  if (filters.genres.length) params.set("genre", filters.genres.join(","));
  if (filters.country) params.set("country", filters.country);
  if (filters.year) params.set("year", String(filters.year));
  if (filters.rating) params.set("rating", String(filters.rating));
  if (filters.age !== null) params.set("age", String(filters.age));
  if (filters.video) params.set("video", "1");
  if (filters.sort !== "popular") params.set("sort", filters.sort);
  if (filters.page > 1) params.set("page", String(filters.page));
  const query = params.toString();
  return query ? `/catalog?${query}` : "/catalog";
}

export type FilterChip = { key: string; label: string; without: CatalogFilters };

/** Выбранные фильтры: подпись и фильтры без этого пункта. */
export function describeFilters(filters: CatalogFilters, { genres, countries }: FilterNames): FilterChip[] {
  const { kind, country, year, rating, age, video } = filters;
  const chip = (key: string, label: string, change: Partial<CatalogFilters>): FilterChip => ({
    key, label, without: { ...filters, page: 1, ...change },
  });
  return [
    kind && chip("kind", kindLabels[kind], { kind: null }),
    ...filters.genres.map((slug) =>
      chip(`genre-${slug}`, genres.find((g) => g.slug === slug)?.name ?? slug, { genres: filters.genres.filter((other) => other !== slug) }),
    ),
    country && chip("country", countries.find((c) => c.code === country)?.name ?? country, { country: null }),
    year && chip("year", String(year), { year: null }),
    rating && chip("rating", ratingLabel(rating), { rating: null }),
    age !== null && chip("age", ageLabel(age), { age: null }),
    video && chip("video", "Есть видео", { video: false }),
  ].filter((item) => typeof item === "object" && item !== null);
}
