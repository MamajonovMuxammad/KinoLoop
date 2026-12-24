import type { TitleInput } from "@/modules/catalog";

export function makeTitle(tmdbId: number, overrides: Partial<TitleInput> = {}): TitleInput {
  return {
    kind: "movie", tmdbId, name: `Фильм ${tmdbId}`, originalName: `Film ${tmdbId}`, overview: null,
    releaseDate: "2020-01-01", year: 2020, minutes: 90, ongoing: false, ageLabel: null, ageCountry: null, ageMin: null,
    rating: null, votes: 0, popularity: 1, posterPath: null, backdropPath: null, stills: [], trailerKey: null,
    similarTmdbIds: [], collection: null, genres: [], countries: [], credits: [], seasons: [], ...overrides,
  };
}

export const makeSeason = (number: number, episodes: number): TitleInput["seasons"][number] => ({
  number, name: `Сезон ${number}`, airDate: null, posterPath: null,
  episodes: Array.from({ length: episodes }, (_, i) => ({
    number: i + 1, name: `Серия ${i + 1}`, overview: null, airDate: null, minutes: 40, stillPath: null,
  })),
});

export const makeCredit = (tmdbId: number, name: string, role: TitleInput["credits"][number]["role"] = "actor") => ({
  person: { tmdbId, name, originalName: name, photoPath: null }, role, character: null, position: 0,
});

export const TRUNCATE = "TRUNCATE title, person, genre, country, collection, sync_run RESTART IDENTITY CASCADE";
