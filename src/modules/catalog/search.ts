import { and, asc, count, desc, eq, gte, isNotNull, lte, sql, type SQL } from "drizzle-orm";
import type { Database } from "@/db/client";
import { country, genre, title, titleCountry, titleGenre, videoSource } from "@/db/schema";
import type { CatalogFilters } from "./filters";
import { normalizeSearch } from "./search-text";

export const PAGE_SIZE = 24;
/** Подобрано на настоящих названиях и опечатках вроде «мстетели» и «godfater». */
const TYPO_THRESHOLD = 0.5;
/** В более коротких словах опечатка похожа на всё подряд. */
const TYPO_MIN_LENGTH = 4;
/** Столько голосов добавляем каждому, чтобы записи с парой оценок не оказывались вверху «Популярных» и «По оценке». */
const EXTRA_VOTES = 500;
const AVERAGE_RATING = 6.5;

const card = {
  id: title.id,
  slug: title.slug,
  kind: title.kind,
  // У записи с данными название есть всегда, это проверяет база.
  name: sql<string>`${title.name}`,
  year: title.year,
  posterPath: title.posterPath,
};

/** Записи, данные которых стёрты по сроку, не показываем. */
const isShown = isNotNull(title.fetchedAt);

/** Страницы накапливаются: page=3 отдаёт первые три, чтобы ссылка и «Назад» открывали то же самое. */
export async function searchTitles(db: Database, filters: CatalogFilters) {
  const query = normalizeSearch(filters.q);
  // Запрос из одних знаков ничего не ищет, но и показывать весь каталог на него нельзя.
  if (filters.q && !query) return { items: [], total: 0 };

  const contains = sql`position(${query} in ${title.searchText}) > 0`;
  const similarity = sql`word_similarity(${query}, ${title.searchText})`;
  const matches = query.length >= TYPO_MIN_LENGTH ? sql`(${contains} or ${similarity} >= ${TYPO_THRESHOLD})` : contains;

  const where = and(
    isShown,
    query ? matches : undefined,
    filters.kind ? eq(title.kind, filters.kind) : undefined,
    ...filters.genres.map(
      (slug) => sql`exists (select 1 from title_genre tg join genre g on g.id = tg.genre_id where tg.title_id = ${title.id} and g.slug = ${slug})`,
    ),
    filters.country
      ? sql`exists (select 1 from title_country tc where tc.title_id = ${title.id} and tc.country_code = ${filters.country})`
      : undefined,
    filters.year ? eq(title.year, filters.year) : undefined,
    filters.rating ? gte(title.rating, filters.rating) : undefined,
    filters.age !== null ? lte(title.ageMin, filters.age) : undefined,
    filters.video
      ? sql`${title.id} in (
          select title_id from video_source where title_id is not null
          union all select s.title_id from video_source v join episode e on e.id = v.episode_id join season s on s.id = e.season_id)`
      : undefined,
  );

  const byPopularity = sql`${title.popularity} * ${title.votes} / (${title.votes} + ${EXTRA_VOTES}) desc, ${title.popularity} desc`;
  const released = sql`coalesce(${title.releaseDate}, make_date(${title.year}, 1, 1))`;
  const orders: Record<CatalogFilters["sort"], SQL[]> = {
    popular: query ? [desc(contains), desc(similarity), byPopularity] : [byPopularity],
    rating: [
      sql`(${title.rating} * ${title.votes} + ${AVERAGE_RATING * EXTRA_VOTES}) / (${title.votes} + ${EXTRA_VOTES}) desc nulls last`,
      byPopularity,
    ],
    new: [sql`${released} > current_date`, sql`${released} desc nulls last`, byPopularity],
  };

  const [items, [{ total }]] = await Promise.all([
    db
      .select(card)
      .from(title)
      .where(where)
      .orderBy(...orders[filters.sort], asc(title.id))
      .limit(filters.page * PAGE_SIZE),
    db.select({ total: count() }).from(title).where(where),
  ]);
  return { items, total };
}

/** Только то, по чему что-то найдётся. */
export async function getFilterOptions(db: Database) {
  const [genres, countries, years, videos] = await Promise.all([
    db
      .select({ slug: genre.slug, name: genre.name })
      .from(genre)
      .where(sql`exists (select 1 from ${titleGenre} where ${titleGenre.genreId} = ${genre.id})`)
      .orderBy(asc(genre.name)),
    db
      .select({ code: country.code, name: country.name })
      .from(country)
      .where(sql`exists (select 1 from ${titleCountry} where ${titleCountry.countryCode} = ${country.code})`)
      .orderBy(asc(country.name)),
    db.selectDistinct({ year: title.year }).from(title).where(isNotNull(title.year)).orderBy(desc(title.year)),
    db.select({ id: videoSource.id }).from(videoSource).limit(1),
  ]);
  return { genres, countries, years: years.flatMap(({ year }) => year ?? []), hasVideo: videos.length > 0 };
}

export type FilterOptions = Awaited<ReturnType<typeof getFilterOptions>>;
