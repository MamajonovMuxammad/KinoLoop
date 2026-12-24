import type { CreditRole, TitleKind } from "@/db/enums";
import type { PersonInput } from "@/modules/people";

export type EpisodeInput = {
  number: number;
  name: string | null;
  overview: string | null;
  airDate: string | null;
  minutes: number | null;
  stillPath: string | null;
};

export type SeasonInput = {
  number: number;
  name: string | null;
  airDate: string | null;
  posterPath: string | null;
  episodes: EpisodeInput[];
};

/** Фильм или сериал в нашем виде, о формате источника не знает. */
export type TitleInput = {
  kind: TitleKind;
  tmdbId: number;
  name: string;
  originalName: string;
  overview: string | null;
  releaseDate: string | null;
  year: number | null;
  minutes: number | null;
  ongoing: boolean;
  ageLabel: string | null;
  ageCountry: string | null;
  ageMin: number | null;
  rating: number | null;
  votes: number;
  popularity: number;
  posterPath: string | null;
  backdropPath: string | null;
  stills: string[];
  trailerKey: string | null;
  similarTmdbIds: number[];
  collection: { id: number; name: string } | null;
  genres: { id: number; slug: string; name: string }[];
  countries: { code: string; name: string }[];
  credits: { person: PersonInput; role: CreditRole; character: string | null; position: number }[];
  seasons: SeasonInput[];
};
