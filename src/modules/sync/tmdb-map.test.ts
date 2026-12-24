import { describe, expect, it } from "vitest";
import { rawEpisode, rawMovie, rawSeason, rawShow } from "../../../tests/support/tmdb";
import { mapMovie, mapShow } from "./tmdb-map";

const cert = (country: string, ...values: string[]) => ({
  iso_3166_1: country, release_dates: values.map((certification) => ({ certification })),
});

describe("фильм", () => {
  it("переводится в наш вид", () => {
    const film = mapMovie(rawMovie());
    expect(film).toMatchObject({
      kind: "movie", tmdbId: 1, name: "Тихий берег", originalName: "Quiet Shore", year: 2019, releaseDate: "2019-05-04",
      minutes: 101, rating: 7.4, votes: 1200, ageLabel: "16+", ageCountry: "RU", ageMin: 16,
      stills: ["/s1.jpg"], similarTmdbIds: [5, 6], collection: { id: 77, name: "Берег" },
      countries: [{ code: "US", name: "Соединенные Штаты" }], trailerKey: "en-official", seasons: [],
    });
    expect(film.genres.map((g) => g.slug)).toEqual(["drama", "fantastika"]);
    expect(film.credits.map((c) => [c.role, c.person.name, c.character])).toEqual([
      ["actor", "Анна Первая", "Мария"], ["actor", "Иван Второй", null], ["director", "Пётр Третий", null],
    ]);
  });

  it("пустые значения не становятся датой, длительностью и оценкой", () => {
    const film = mapMovie(rawMovie({ release_date: "", runtime: 0, vote_average: 0, vote_count: 0, overview: "", poster_path: null, belongs_to_collection: null, videos: { results: [] } }));
    expect(film).toMatchObject({ releaseDate: null, year: null, minutes: null, rating: null, overview: null, posterPath: null, collection: null, trailerKey: null });
  });

  it("описание не на русском не берёт", () => {
    expect(mapMovie(rawMovie({ overview: "A lighthouse keeper finds a letter." })).overview).toBeNull();
  });

  it("трейлер: официальный русский важнее английского, неофициальный не берём", () => {
    const video = (key: string, iso_639_1: string, official: boolean, site = "YouTube", type = "Trailer") => ({ key, iso_639_1, official, site, type });
    const key = (...results: unknown[]) => mapMovie(rawMovie({ videos: { results } })).trailerKey;
    expect(key(video("en", "en", true), video("ru", "ru", true))).toBe("ru");
    expect(key(video("fan", "ru", false))).toBeNull();
    expect(key(video("vimeo", "ru", true, "Vimeo"), video("clip", "ru", true, "YouTube", "Clip"))).toBeNull();
    expect(key(video("teaser", "ru", true, "YouTube", "Teaser"), video("en", "en", true))).toBe("en");
  });

  it("возраст: российский, иначе чужой с его страной, иначе неизвестен", () => {
    const age = (...results: unknown[]) => {
      const { ageLabel, ageCountry, ageMin } = mapMovie(rawMovie({ release_dates: { results } }));
      return [ageLabel, ageCountry, ageMin];
    };
    expect(age(cert("US", "R"), cert("RU", "12+", "18+"))).toEqual(["18+", "RU", 18]);
    expect(age(cert("RU", ""), cert("US", "NR", "PG-13"))).toEqual(["PG-13", "US", 13]);
    expect(age(cert("FR", "TP"))).toEqual([null, null, null]);
  });

  it("взрослое помечает", () => {
    expect(mapMovie(rawMovie()).adult).toBe(false);
    expect(mapMovie(rawMovie({ adult: true })).adult).toBe(true);
    expect(mapMovie(rawMovie({ softcore: true })).adult).toBe(true);
  });

  it("человек в титрах дважды записывается один раз на роль, актёров не больше 20", () => {
    const actor = (id: number, order: number) => ({ id, name: `А ${id}`, original_name: "A", character: "", order, profile_path: null, known_for_department: "Acting" });
    const cast = [actor(1, 0), actor(1, 1), ...Array.from({ length: 30 }, (_, i) => actor(i + 2, i + 2))];
    const film = mapMovie(rawMovie({ credits: { cast, crew: [] } }));
    expect(film.credits).toHaveLength(20);
    expect(new Set(film.credits.map((c) => c.person.tmdbId)).size).toBe(20);
  });
});

describe("сериал", () => {
  it("раскладывает жанры, страны, создателей и серии", () => {
    const show = mapShow(rawShow(), [rawSeason(2, 1), rawSeason(1, 2)]);
    expect(show).toMatchObject({ kind: "tv", name: "Дальний свет", ongoing: true, minutes: 50, ageLabel: "TV-14", ageCountry: "US", ageMin: 14, countries: [{ code: "SU", name: "СССР" }] });
    expect(show.genres.map((g) => g.name)).toEqual(["Фантастика", "Фэнтези", "Драма"]);
    expect(show.credits.map((c) => [c.role, c.character])).toEqual([["actor", "Врач"], ["creator", null]]);
    expect(show.seasons.map((s) => [s.number, s.episodes.length])).toEqual([[1, 2], [2, 1]]);
  });

  it("повтор номера серии не задваивает её", () => {
    const show = mapShow(rawShow(), [rawSeason(1, 0, { episodes: [rawEpisode(1), rawEpisode(1), rawEpisode(2, { runtime: 0, air_date: "" })] })]);
    expect(show.seasons[0].episodes.map((e) => [e.number, e.minutes, e.airDate])).toEqual([[1, 50, "2020-01-01"], [2, null, null]]);
  });
});
