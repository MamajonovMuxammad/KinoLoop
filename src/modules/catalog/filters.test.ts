import { describe, expect, it } from "vitest";
import { catalogHref, defaultFilters, describeFilters, parseFilters, type CatalogFilters } from "./filters";

const options = {
  genres: [{ slug: "drama", name: "Драма" }, { slug: "fentezi", name: "Фэнтези" }],
  countries: [{ code: "FR", name: "Франция" }],
};
const all: CatalogFilters = {
  q: "тихий & берег", kind: "tv", genres: ["fentezi", "drama"], country: "FR", year: 2013, rating: 7, age: 12, video: true, sort: "new", page: 3,
};

describe("parseFilters", () => {
  it("читает все параметры адреса", () => {
    expect(
      parseFilters({
        q: " дюна ", kind: "movie", genre: "drama,fentezi", country: "US", year: "2021", rating: "8", age: "0", video: "1", sort: "rating", page: "2",
      }),
    ).toEqual({ q: "дюна", kind: "movie", genres: ["drama", "fentezi"], country: "US", year: 2021, rating: 8, age: 0, video: true, sort: "rating", page: 2 });
  });

  it("испорченные значения отбрасывает по одному, остальные оставляет", () => {
    expect(
      parseFilters({
        kind: "porno", genre: "drama,<b>,drama,,Д", country: "usa", year: "20x3", rating: "7.5", age: "13", video: "да", sort: "'", page: "0",
      }),
    ).toEqual({ ...defaultFilters, genres: ["drama"] });
    expect(parseFilters({ rating: "4", page: "99999", year: "1", kind: "tv" })).toEqual({ ...defaultFilters, kind: "tv" });
  });

  it("при повторе параметра берёт первый и обрезает длинный запрос", () => {
    expect(parseFilters({ kind: ["movie", "tv"], q: "я".repeat(500) })).toMatchObject({ kind: "movie", q: "я".repeat(80) });
  });
});

describe("catalogHref", () => {
  it("не пишет в адрес значения по умолчанию", () => {
    expect(catalogHref(defaultFilters)).toBe("/catalog");
  });

  it("переживает путь туда и обратно", () => {
    const url = new URL(catalogHref(all), "http://x");
    expect(parseFilters(Object.fromEntries(url.searchParams))).toEqual(all);
    expect(catalogHref({ ...defaultFilters, age: 0 })).toBe("/catalog?age=0");
  });
});

describe("describeFilters", () => {
  it("называет каждый фильтр и даёт адрес без него, начиная с первой страницы", () => {
    const chips = describeFilters(all, options);
    expect(chips.map((chip) => chip.label)).toEqual(["Сериалы", "Фэнтези", "Драма", "Франция", "2013", "Оценка от 7", "До 12+", "Есть видео"]);
    expect(chips[1].without).toEqual({ ...all, genres: ["drama"], page: 1 });
    expect(chips.at(-1)?.without).toEqual({ ...all, video: false, page: 1 });
  });

  it("неизвестные жанр и страну тоже можно снять", () => {
    expect(describeFilters({ ...defaultFilters, genres: ["net"], country: "ZZ" }, options).map((chip) => chip.label)).toEqual(["net", "ZZ"]);
  });
});
