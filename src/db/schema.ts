import { sql } from "drizzle-orm";
import { boolean, char, check, date, index, integer, jsonb, pgTable, primaryKey, real, text, timestamp, unique } from "drizzle-orm/pg-core";
import { creditRoles, syncModes, titleKinds, videoKinds } from "./enums";

const id = () => integer("id").primaryKey().generatedAlwaysAsIdentity();
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const strings = (name: string) => text(name).array().notNull().default(sql`'{}'`);

/** Части одной серии фильмов. id источника. */
export const collection = pgTable("collection", {
  id: integer("id").primaryKey(),
  name: text("name").notNull(),
});

/**
 * Фильм или сериал. Постоянны только id, slug, kind и tmdb_id: на них держатся ссылки, избранное и прогресс.
 * Остальное получено из TMDB и живёт не дольше 6 месяцев. Пустой fetched_at: данные удалены по сроку, запись не показываем.
 */
export const title = pgTable(
  "title",
  {
    id: id(),
    slug: text("slug").notNull().unique(),
    kind: text("kind", { enum: titleKinds }).notNull(),
    tmdbId: integer("tmdb_id").notNull(),
    name: text("name"),
    originalName: text("original_name"),
    /** Все названия строкой для поиска, заполняет saveTitles. */
    searchText: text("search_text").notNull().default(""),
    overview: text("overview"),
    releaseDate: date("release_date"),
    year: integer("year"),
    minutes: integer("minutes"),
    ongoing: boolean("ongoing").notNull().default(false),
    /** Надпись как у источника и страна, которая её дала. */
    ageLabel: text("age_label"),
    ageCountry: char("age_country", { length: 2 }),
    /** Число для фильтра. */
    ageMin: integer("age_min"),
    rating: real("rating"),
    votes: integer("votes").notNull().default(0),
    popularity: real("popularity").notNull().default(0),
    posterPath: text("poster_path"),
    backdropPath: text("backdrop_path"),
    stills: strings("stills"),
    trailerKey: text("trailer_key"),
    similarTmdbIds: integer("similar_tmdb_ids").array().notNull().default(sql`'{}'`),
    collectionId: integer("collection_id").references(() => collection.id),
    fetchedAt: timestamp("fetched_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    unique("title_kind_tmdb_key").on(t.kind, t.tmdbId),
    index("title_popularity_idx").on(t.popularity.desc()),
    index("title_year_idx").on(t.year),
    index("title_collection_idx").on(t.collectionId),
    index("title_fetched_idx").on(t.fetchedAt),
    check("title_name_check", sql`${t.fetchedAt} is null or (${t.name} is not null and ${t.originalName} is not null)`),
  ],
);

export const genre = pgTable("genre", {
  id: integer("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
});

export const titleGenre = pgTable(
  "title_genre",
  {
    titleId: integer("title_id").notNull().references(() => title.id, { onDelete: "cascade" }),
    genreId: integer("genre_id").notNull().references(() => genre.id),
  },
  (t) => [primaryKey({ columns: [t.titleId, t.genreId] }), index("title_genre_genre_idx").on(t.genreId)],
);

export const country = pgTable("country", {
  code: char("code", { length: 2 }).primaryKey(),
  name: text("name").notNull(),
});

export const titleCountry = pgTable(
  "title_country",
  {
    titleId: integer("title_id").notNull().references(() => title.id, { onDelete: "cascade" }),
    countryCode: char("country_code", { length: 2 }).notNull().references(() => country.code),
  },
  (t) => [primaryKey({ columns: [t.titleId, t.countryCode] }), index("title_country_country_idx").on(t.countryCode)],
);

export const person = pgTable(
  "person",
  {
    id: id(),
    slug: text("slug").notNull().unique(),
    tmdbId: integer("tmdb_id").notNull().unique(),
    name: text("name").notNull(),
    originalName: text("original_name").notNull(),
    photoPath: text("photo_path"),
    fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("person_fetched_idx").on(t.fetchedAt)],
);

export const credit = pgTable(
  "credit",
  {
    titleId: integer("title_id").notNull().references(() => title.id, { onDelete: "cascade" }),
    personId: integer("person_id").notNull().references(() => person.id, { onDelete: "cascade" }),
    role: text("role", { enum: creditRoles }).notNull(),
    character: text("character"),
    position: integer("position").notNull(),
  },
  (t) => [primaryKey({ columns: [t.titleId, t.personId, t.role] }), index("credit_person_idx").on(t.personId)],
);

export const season = pgTable(
  "season",
  {
    id: id(),
    titleId: integer("title_id").notNull().references(() => title.id, { onDelete: "cascade" }),
    number: integer("number").notNull(),
    name: text("name"),
    airDate: date("air_date"),
    posterPath: text("poster_path"),
  },
  (t) => [unique("season_title_number_key").on(t.titleId, t.number), check("season_number_check", sql`${t.number} > 0`)],
);

export const episode = pgTable(
  "episode",
  {
    id: id(),
    seasonId: integer("season_id").notNull().references(() => season.id, { onDelete: "cascade" }),
    number: integer("number").notNull(),
    name: text("name"),
    overview: text("overview"),
    airDate: date("air_date"),
    minutes: integer("minutes"),
    stillPath: text("still_path"),
  },
  (t) => [unique("episode_season_number_key").on(t.seasonId, t.number), check("episode_number_check", sql`${t.number} >= 0`)],
);

export type Subtitle = { lang: string; label: string; url: string };

/** Видео фильма или серии. Без основания для показа и ссылки на него база запись не примет. */
export const videoSource = pgTable(
  "video_source",
  {
    id: id(),
    titleId: integer("title_id").references(() => title.id, { onDelete: "cascade" }),
    episodeId: integer("episode_id").references(() => episode.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: videoKinds }).notNull(),
    url: text("url").notNull(),
    /** Озвучка, например «Русский дубляж». */
    label: text("label"),
    /** Высота кадра. Нужна файлам: у потока качества перечислены внутри. */
    height: integer("height"),
    subtitles: jsonb("subtitles").$type<Subtitle[]>().notNull().default([]),
    introStart: integer("intro_start"),
    introEnd: integer("intro_end"),
    isTest: boolean("is_test").notNull().default(false),
    license: text("license").notNull(),
    licenseUrl: text("license_url").notNull(),
    position: integer("position").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [
    index("video_source_title_idx").on(t.titleId),
    index("video_source_episode_idx").on(t.episodeId),
    check("video_source_target_check", sql`num_nonnulls(${t.titleId}, ${t.episodeId}) = 1`),
    check("video_source_url_check", sql`${t.url} like 'https://%'`),
    check("video_source_license_check", sql`length(trim(${t.license})) > 0`),
    check("video_source_license_url_check", sql`${t.licenseUrl} like 'https://_%'`),
    check("video_source_intro_check", sql`num_nulls(${t.introStart}, ${t.introEnd}) = 2 or (${t.introStart} >= 0 and ${t.introEnd} > ${t.introStart})`),
  ],
);

export const syncRun = pgTable("sync_run", {
  id: id(),
  mode: text("mode", { enum: syncModes }).notNull(),
  status: text("status", { enum: ["running", "ok", "failed"] }).notNull(),
  saved: integer("saved").notNull().default(0),
  skipped: integer("skipped").notNull().default(0),
  error: text("error"),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
});
