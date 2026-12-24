import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { episode, title, videoSource } from "@/db/schema";
import { defaultFilters, getFilterOptions, purgeStale, saveTitles, searchTitles, type CatalogFilters } from "@/modules/catalog";
import { createTestDb } from "../support/db";
import { makeSeason, makeTitle } from "../support/title";

const drama = { id: 18, slug: "drama", name: "Драма" };
const fantasy = { id: 14, slug: "fentezi", name: "Фэнтези" };
const france = { code: "FR", name: "Франция" };
const japan = { code: "JP", name: "Япония" };

let test: Awaited<ReturnType<typeof createTestDb>>;
beforeAll(async () => {
  test = await createTestDb();
  await saveTitles(test.db, [makeTitle(900, { name: "Стёртый", genres: [{ id: 1, slug: "stertyy", name: "Стёртый жанр" }], year: 1950 })], new Date("2020-01-01"));
  await purgeStale(test.db, new Date("2020-02-01"));
  await saveTitles(test.db, [
    makeTitle(1, { name: "Крёстный отец", originalName: "The Godfather", year: 1972, releaseDate: "1972-03-14", rating: 8.7, votes: 20000, popularity: 90, ageMin: 17, genres: [drama], countries: [france, japan] }),
    makeTitle(2, { name: "Тёмный лес", originalName: "Dark Forest", year: 2023, releaseDate: "2023-05-01", rating: 9.9, votes: 3, popularity: 80, ageMin: 12, genres: [drama, fantasy], countries: [japan] }),
    makeTitle(3, { kind: "tv", name: "Ёжик 100%", originalName: "Hedgehog", year: 2024, releaseDate: "2024-05-01", rating: 7, votes: 900, popularity: 70, ageMin: 6, genres: [fantasy], seasons: [makeSeason(1, 2)] }),
    makeTitle(4, { name: "Будущее", originalName: "Future", year: 2099, releaseDate: "2099-01-01", popularity: 60 }),
    ...Array.from({ length: 60 }, (_, i) => makeTitle(100 + i, { name: `Проба ${i}`, originalName: `Filler ${i}`, year: 1990, releaseDate: "1990-01-01", rating: 5, votes: 500, popularity: 1 })),
  ]);
  const license = { kind: "hls" as const, url: "https://example.org/a.m3u8", license: "CC BY 3.0", licenseUrl: "https://example.org/license" };
  const [movie] = await test.db.select({ id: title.id }).from(title).where(eq(title.name, "Тёмный лес"));
  const [first] = await test.db.select({ id: episode.id }).from(episode).limit(1);
  await test.db.insert(videoSource).values([{ ...license, titleId: movie.id }, { ...license, episodeId: first.id }]);
}, 30_000);
afterAll(() => test?.pool.end());

const search = (filters: Partial<CatalogFilters>) => searchTitles(test.db, { ...defaultFilters, ...filters });
const names = async (filters: Partial<CatalogFilters>) => (await search(filters)).items.map((item) => item.name);

describe("поиск", () => {
  it.each([
    ["крестный", "Крёстный отец"],
    ["КРЁСТНЫЙ ОТЕЦ", "Крёстный отец"],
    ["кресный отец", "Крёстный отец"],
    ["godfather", "Крёстный отец"],
    ["godfater", "Крёстный отец"],
    ["темный лес", "Тёмный лес"],
    ["ежик", "Ёжик 100%"],
    ["100%", "Ёжик 100%"],
    ["лес", "Тёмный лес"],
  ])("«%s» первым находит «%s»", async (q, expected) => {
    expect((await names({ q }))[0]).toBe(expected);
  });

  it("посторонний запрос и одни знаки ничего не находят", async () => {
    expect(await search({ q: "квадрокоптер" })).toEqual({ items: [], total: 0 });
    expect(await search({ q: "%%% _" })).toEqual({ items: [], total: 0 });
    expect(await search({ q: "'; drop table title; --" })).toMatchObject({ total: 0 });
  });

  it("стёртые по сроку записи не видны", async () => {
    expect((await search({})).total).toBe(64);
    expect(await names({ q: "стертый" })).toEqual([]);
  });
});

describe("фильтры", () => {
  it("несколько жанров должны совпасть все сразу", async () => {
    expect(await names({ genres: ["drama"] })).toEqual(["Крёстный отец", "Тёмный лес"]);
    expect(await names({ genres: ["drama", "fentezi"] })).toEqual(["Тёмный лес"]);
    expect(await names({ genres: ["net"] })).toEqual([]);
  });

  it.each([
    ["вид", { kind: "tv" as const }, ["Ёжик 100%"]],
    ["страна", { country: "JP" }, ["Крёстный отец", "Тёмный лес"]],
    ["год", { year: 1972 }, ["Крёстный отец"]],
    ["оценка", { rating: 7 }, ["Крёстный отец", "Ёжик 100%", "Тёмный лес"]],
    ["возраст, без указанного не показываем", { age: 12 }, ["Ёжик 100%", "Тёмный лес"]],
    ["видео у фильма или серии", { video: true }, ["Ёжик 100%", "Тёмный лес"]],
    ["всё вместе с поиском", { q: "лес", genres: ["drama"], year: 2023 }, ["Тёмный лес"]],
  ])("%s", async (_, filters, expected) => {
    expect(await names(filters)).toEqual(expected);
  });

  it("предлагает только то, по чему что-то найдётся", async () => {
    expect(await getFilterOptions(test.db)).toEqual({
      genres: [{ slug: "drama", name: "Драма" }, { slug: "fentezi", name: "Фэнтези" }],
      countries: [france, japan],
      years: [2099, 2024, 2023, 1990, 1972],
      hasVideo: true,
    });
  });
});

describe("сортировка и страницы", () => {
  it("популярное с парой оценок не обгоняет известное", async () => {
    expect((await names({})).slice(0, 2)).toEqual(["Крёстный отец", "Ёжик 100%"]);
  });

  it("по оценке учитывает число голосов", async () => {
    expect((await names({ sort: "rating" })).slice(0, 3)).toEqual(["Крёстный отец", "Ёжик 100%", "Тёмный лес"]);
    expect((await names({ sort: "rating", page: 9 })).at(-1)).toBe("Будущее");
  });

  it("сначала новые, ещё не вышедшие в конце", async () => {
    const list = await names({ sort: "new", page: 9 });
    expect(list.slice(0, 2)).toEqual(["Ёжик 100%", "Тёмный лес"]);
    expect(list.at(-1)).toBe("Будущее");
  });

  it("страницы накапливаются без повторов", async () => {
    const one = await search({});
    const two = await search({ page: 2 });
    expect([one.items.length, two.items.length, one.total]).toEqual([24, 48, 64]);
    expect(two.items.slice(0, 24)).toEqual(one.items);
    expect(new Set(two.items.map((item) => item.id)).size).toBe(48);
  });
});
