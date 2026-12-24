/** Выдуманные ответы в формате TMDB. Настоящих данных в репозитории нет. */
type Json = Record<string, unknown>;

export const rawListed = (id: number, overrides: Json = {}): Json => ({
  id, title: `Фильм ${id}`, overview: "Описание", adult: false, ...overrides,
});

export const rawMovie = (overrides: Json = {}): Json => ({
  id: 1, adult: false, softcore: false,
  title: "Тихий берег", original_title: "Quiet Shore", overview: "Смотритель маяка находит письмо.",
  release_date: "2019-05-04", runtime: 101, vote_average: 7.36, vote_count: 1200, popularity: 45.5,
  poster_path: "/p.jpg", backdrop_path: "/b.jpg",
  belongs_to_collection: { id: 77, name: "Берег (Коллекция)" },
  genres: [{ id: 18, name: "драма" }, { id: 878, name: "фантастика" }],
  origin_country: ["US"], production_countries: [{ iso_3166_1: "DE" }, { iso_3166_1: "US" }],
  release_dates: { results: [{ iso_3166_1: "RU", release_dates: [{ certification: "" }, { certification: "16+" }] }] },
  credits: {
    cast: [
      { id: 11, name: "Анна Первая", original_name: "Anna First", character: "Мария", order: 0, profile_path: "/a.jpg", known_for_department: "Acting" },
      { id: 12, name: "Иван Второй", original_name: "Ivan Second", character: "", order: 1, profile_path: null, known_for_department: "Acting" },
    ],
    crew: [
      { id: 13, name: "Пётр Третий", original_name: "Petr Third", job: "Director", profile_path: null, known_for_department: "Directing" },
      { id: 14, name: "Не нужен", original_name: "Skip", job: "Editor", profile_path: null, known_for_department: "Editing" },
    ],
  },
  videos: { results: [
    { site: "YouTube", key: "en-official", type: "Trailer", official: true, iso_639_1: "en" },
    { site: "YouTube", key: "ru-fan", type: "Trailer", official: false, iso_639_1: "ru" },
  ] },
  images: { backdrops: [{ file_path: "/s1.jpg", iso_639_1: null }, { file_path: "/text.jpg", iso_639_1: "en" }, { file_path: "/b.jpg", iso_639_1: null }] },
  recommendations: { results: [{ id: 5 }, { id: 6 }] },
  ...overrides,
});

export const rawEpisode = (n: number, overrides: Json = {}): Json => ({
  episode_number: n, name: `Глава ${n}`, overview: "", air_date: "2020-01-01", runtime: 50, still_path: null, ...overrides,
});

export const rawSeason = (n: number, episodes: number, overrides: Json = {}): Json => ({
  season_number: n, name: `Сезон ${n}`, air_date: "2020-01-01", poster_path: null,
  episodes: Array.from({ length: episodes }, (_, i) => rawEpisode(i + 1)), ...overrides,
});

export const rawShow = (overrides: Json = {}): Json => ({
  id: 1, adult: false, name: "Дальний свет", original_name: "Far Light", overview: "Город остаётся без электричества.",
  first_air_date: "2020-01-01", episode_run_time: [], in_production: true, vote_average: 8, vote_count: 300, popularity: 20,
  poster_path: "/p.jpg", backdrop_path: null, genres: [{ id: 10765, name: "НФ и Фэнтези" }, { id: 18, name: "драма" }],
  origin_country: ["SU"], production_countries: [],
  seasons: [{ season_number: 0 }, { season_number: 1 }, { season_number: 2 }],
  created_by: [{ id: 13, name: "Пётр Третий", original_name: "Petr Third", profile_path: null }],
  content_ratings: { results: [{ iso_3166_1: "US", rating: "TV-14" }] },
  aggregate_credits: { cast: [{ id: 11, name: "Анна Первая", original_name: "Anna First", order: 0, profile_path: null, known_for_department: "Acting", roles: [{ character: "Врач" }] }] },
  videos: { results: [] }, images: { backdrops: [] }, recommendations: { results: [] },
  ...overrides,
});
