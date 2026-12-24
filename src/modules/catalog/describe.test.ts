import { describe, expect, it } from "vitest";
import { episodeName, episodeParts, formatAge, formatDate, formatGenres, formatMinutes, formatRating, pickPart, pickSeason, plural } from "./describe";

const nbsp = (text: string) => text.replaceAll(" ", "\u00a0");

it.each([[8, "8 мин"], [60, "1 ч"], [101, "1 ч 41 мин"], [0, null], [null, null]])("длительность %s", (minutes, expected) => {
  expect(formatMinutes(minutes)).toBe(expected && nbsp(expected));
});

it("оценка с запятой и источником, без голосов её нет", () => {
  expect(formatRating(7.36, 1200)).toBe(nbsp("7,4 на TMDB"));
  expect(formatRating(8, 10)).toBe(nbsp("8,0 на TMDB"));
  expect(formatRating(0, 0)).toBeNull();
  expect(formatRating(null, 5)).toBeNull();
});

it("чужой возраст не выдаём за российский", () => {
  expect(formatAge("16+", "RU")).toBe("16+");
  expect(formatAge("PG-13", "US")).toBe(nbsp("PG-13 (США)"));
  expect(formatAge("12", "DE")).toBe(nbsp("12 (Германия)"));
  expect(formatAge("X", "FR")).toBe(nbsp("X (FR)"));
  expect(formatAge(null, null)).toBe("Возраст не указан");
});

it("безымянные серии называем одинаково", () => {
  expect(episodeName(5, "Эпизод 5")).toBe("Серия 5");
  expect(episodeName(5, "Episode 5")).toBe("Серия 5");
  expect(episodeName(5, null)).toBe("Серия 5");
  expect(episodeName(1, "Долина")).toBe("1. Долина");
  expect(episodeName(5, "Эпизод 5. Возвращение")).toBe("5. Эпизод 5. Возвращение");
});

it("дата без «г.», жанры одной строкой", () => {
  expect(formatDate("2017-07-05")).toBe("5 июля 2017");
  expect(formatGenres(["Боевик", "Драма"])).toBe("Боевик, драма");
  expect(formatGenres([])).toBe("");
});

it("склоняет числа", () => {
  const seasons = (n: number) => plural(n, ["сезон", "сезона", "сезонов"]);
  expect([1, 2, 5, 11, 21, 68].map(seasons)).toEqual(["сезон", "сезона", "сезонов", "сезонов", "сезон", "сезонов"]);
});

describe("выбор сезона", () => {
  const seasons = [{ number: 2, episodes: 10 }, { number: 3, episodes: 250 }];

  it("берёт сезон из адреса, иначе первый", () => {
    expect(pickSeason(seasons, "3")?.number).toBe(3);
    for (const wrong of ["1", "abc", "-1", "", undefined, ["3", "2"]]) expect(pickSeason(seasons, wrong)?.number).toBe(2);
    expect(pickSeason([], "1")).toBeNull();
  });

  it("делит длинный сезон на части", () => {
    expect(episodeParts(100)).toBe(1);
    expect(episodeParts(250)).toBe(3);
    expect(pickPart(250, "3")).toBe(3);
    for (const wrong of ["4", "0", "x", undefined]) expect(pickPart(250, wrong)).toBe(1);
  });
});
