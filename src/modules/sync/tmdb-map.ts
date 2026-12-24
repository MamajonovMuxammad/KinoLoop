import { z } from "zod";
import type { TitleInput } from "@/modules/catalog";
import { pickAge } from "./age";
import { toCountries } from "./countries";
import { toGenres } from "./genres";
import type { SourceTitle } from "./source";

const MAX_ACTORS = 20;
const MAX_STILLS = 8;
const MAX_SIMILAR = 20;

const text = z.string().nullish().transform((value) => value?.trim() || null);
const day = z.string().nullish().transform((value) => (value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null));
const positive = z.number().nullish().transform((value) => (value && value > 0 ? Math.round(value) : null));
const results = <T extends z.ZodType>(item: T) => z.object({ results: z.array(item) }).default({ results: [] });

const person = { id: z.int(), name: z.string().min(1), original_name: text, profile_path: text };

const common = {
  id: z.int(),
  adult: z.boolean(),
  softcore: z.boolean().default(false),
  overview: text,
  vote_average: z.number(),
  vote_count: z.int(),
  popularity: z.number(),
  poster_path: text,
  backdrop_path: text,
  genres: z.array(z.object({ id: z.int(), name: z.string() })),
  origin_country: z.array(z.string()).default([]),
  production_countries: z.array(z.object({ iso_3166_1: z.string() })).default([]),
  videos: results(z.object({ site: z.string(), key: z.string(), type: z.string(), official: z.boolean().default(false), iso_639_1: text })),
  images: z.object({ backdrops: z.array(z.object({ file_path: z.string(), iso_639_1: text })) }).default({ backdrops: [] }),
  recommendations: results(z.object({ id: z.int() })),
};

const movieSchema = z.object({
  ...common,
  title: z.string().min(1),
  original_title: z.string().min(1),
  release_date: day,
  runtime: positive,
  belongs_to_collection: z.object({ id: z.int(), name: z.string() }).nullish(),
  release_dates: results(z.object({ iso_3166_1: z.string(), release_dates: z.array(z.object({ certification: z.string() })) })),
  credits: z.object({
    cast: z.array(z.object({ ...person, character: text, order: z.number() })),
    crew: z.array(z.object({ ...person, job: z.string() })),
  }),
});

export const showSchema = z.object({
  ...common,
  name: z.string().min(1),
  original_name: z.string().min(1),
  first_air_date: day,
  episode_run_time: z.array(z.number()).default([]),
  in_production: z.boolean(),
  seasons: z.array(z.object({ season_number: z.int() })),
  created_by: z.array(z.object(person)).default([]),
  content_ratings: results(z.object({ iso_3166_1: z.string(), rating: z.string() })),
  aggregate_credits: z.object({
    cast: z.array(z.object({ ...person, order: z.number(), roles: z.array(z.object({ character: text })).default([]) })),
  }),
});

const seasonSchema = z.object({
  season_number: z.int(),
  name: text,
  air_date: day,
  poster_path: text,
  episodes: z.array(
    z.object({ episode_number: z.int().min(0), name: text, overview: text, air_date: day, runtime: positive, still_path: text }),
  ),
});

type Common = z.infer<z.ZodObject<typeof common>>;
type RawPerson = { id: number; name: string; original_name: string | null; profile_path: string | null };
type Credit = TitleInput["credits"][number];

export const isRussian = (value: string | null | undefined) => /[а-яё]/i.test(value ?? "");
const russianOnly = (value: string | null) => (isRussian(value) ? value : null);
const uniqueBy = <T, K>(items: T[], key: (item: T) => K) => [...new Map(items.toReversed().map((i) => [key(i), i])).values()].toReversed();

const toPerson = (raw: RawPerson) => ({
  tmdbId: raw.id, name: raw.name, originalName: raw.original_name ?? raw.name, photoPath: raw.profile_path,
});

const toCredits = (role: Credit["role"], people: (RawPerson & { character?: string | null })[]): Credit[] =>
  uniqueBy(people, (p) => p.id).map((p, position) => ({ person: toPerson(p), role, character: p.character ?? null, position }));

const byOrder = <T extends { order: number }>(cast: T[]) =>
  uniqueBy(cast.toSorted((a, b) => a.order - b.order), (p) => (p as unknown as RawPerson).id).slice(0, MAX_ACTORS);

/** Только ролики правообладателей. Трейлер важнее тизера, русский важнее английского. */
function pickTrailer(videos: Common["videos"]["results"]): string | null {
  const fitting = videos.filter((v) => v.site === "YouTube" && v.official);
  for (const type of ["Trailer", "Teaser"]) {
    for (const lang of ["ru", "en"]) {
      const found = fitting.find((v) => v.type === type && v.iso_639_1 === lang);
      if (found) return found.key;
    }
  }
  return null;
}

function toCommon(raw: Common, date: string | null) {
  const origin = raw.origin_country.length ? raw.origin_country : raw.production_countries.map((c) => c.iso_3166_1);
  return {
    tmdbId: raw.id,
    adult: raw.adult || raw.softcore,
    overview: russianOnly(raw.overview),
    releaseDate: date,
    year: date ? Number(date.slice(0, 4)) : null,
    rating: raw.vote_count > 0 && raw.vote_average > 0 ? Math.round(raw.vote_average * 10) / 10 : null,
    votes: raw.vote_count,
    popularity: raw.popularity,
    posterPath: raw.poster_path,
    backdropPath: raw.backdrop_path,
    // Кадры с надписями пропускаем, главный кадр не повторяем.
    stills: raw.images.backdrops
      .filter((image) => !image.iso_639_1 && image.file_path !== raw.backdrop_path)
      .slice(0, MAX_STILLS)
      .map((image) => image.file_path),
    trailerKey: pickTrailer(raw.videos.results),
    similarTmdbIds: [...new Set(raw.recommendations.results.map((r) => r.id))].slice(0, MAX_SIMILAR),
    genres: toGenres(raw.genres),
    countries: toCountries(origin),
  };
}

export function mapMovie(input: unknown): SourceTitle {
  const raw = movieSchema.parse(input);
  const collection = raw.belongs_to_collection;
  return {
    ...toCommon(raw, raw.release_date),
    ...pickAge(raw.release_dates.results.map((r) => ({ country: r.iso_3166_1, values: r.release_dates.map((d) => d.certification) }))),
    kind: "movie",
    name: raw.title,
    originalName: raw.original_title,
    minutes: raw.runtime,
    ongoing: false,
    collection: collection ? { id: collection.id, name: collection.name.replace(/\s*\((коллекция|collection)\)$/i, "") } : null,
    credits: [
      ...toCredits("actor", byOrder(raw.credits.cast)),
      ...toCredits("director", raw.credits.crew.filter((c) => c.job === "Director")),
    ],
    seasons: [],
  };
}

export function mapShow(input: unknown, seasonsInput: unknown[]): SourceTitle {
  const raw = showSchema.parse(input);
  const seasons = seasonsInput
    .map((item) => seasonSchema.parse(item))
    .toSorted((a, b) => a.season_number - b.season_number)
    .map((s) => ({
      number: s.season_number,
      name: s.name,
      airDate: s.air_date,
      posterPath: s.poster_path,
      episodes: uniqueBy(s.episodes, (e) => e.episode_number).map((e) => ({
        number: e.episode_number, name: e.name, overview: russianOnly(e.overview), airDate: e.air_date, minutes: e.runtime, stillPath: e.still_path,
      })),
    }));
  const lengths = seasons.flatMap((s) => s.episodes.flatMap((e) => e.minutes ?? [])).toSorted((a, b) => a - b);
  return {
    ...toCommon(raw, raw.first_air_date),
    ...pickAge(raw.content_ratings.results.map((r) => ({ country: r.iso_3166_1, values: [r.rating] }))),
    kind: "tv",
    name: raw.name,
    originalName: raw.original_name,
    // Обычная длина серии: у TMDB это поле чаще всего пустое.
    minutes: lengths[Math.floor(lengths.length / 2)] ?? (raw.episode_run_time[0] || null),
    ongoing: raw.in_production,
    collection: null,
    credits: [
      ...toCredits("actor", byOrder(raw.aggregate_credits.cast).map((p) => ({ ...p, character: p.roles[0]?.character }))),
      ...toCredits("creator", raw.created_by),
    ],
    seasons,
  };
}
