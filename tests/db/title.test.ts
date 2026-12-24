import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { episode, title, videoSource } from "@/db/schema";
import { getEpisodes, getRelated, getTitle, purgeStale, saveTitles } from "@/modules/catalog";
import { getCast, getPerson } from "@/modules/people";
import { createTestDb } from "../support/db";
import { makeCredit, makeSeason, makeTitle } from "../support/title";

const shores = { id: 77, name: "Берег" };
let test: Awaited<ReturnType<typeof createTestDb>>;

beforeAll(async () => {
  test = await createTestDb();
  await saveTitles(test.db, [makeTitle(900, { name: "Стёртый", credits: [makeCredit(90, "Пропавший")] })], new Date("2020-01-01"));
  await purgeStale(test.db, new Date("2020-02-01"));
  await saveTitles(test.db, [
    makeTitle(1, {
      name: "Берег", year: 2019, releaseDate: "2019-01-01", collection: shores, similarTmdbIds: [5, 999, 3, 2, 1],
      genres: [{ id: 18, slug: "drama", name: "Драма" }, { id: 14, slug: "fentezi", name: "Фэнтези" }],
      countries: [{ code: "US", name: "США" }],
      credits: [
        { ...makeCredit(11, "Анна Первая"), character: "Мария", position: 0 },
        { ...makeCredit(12, "Иван Второй"), character: "Смотритель", position: 1 },
        { ...makeCredit(12, "Иван Второй", "director"), position: 0 },
      ],
    }),
    makeTitle(2, { name: "Берег 2", year: 2021, releaseDate: "2021-01-01", collection: shores }),
    makeTitle(3, { name: "Похожий", credits: [{ ...makeCredit(12, "Иван Второй"), character: "Врач" }], year: 2022, releaseDate: "2022-01-01" }),
    makeTitle(4, { name: "Берег 0", year: 2010, releaseDate: "2010-01-01", collection: shores }),
    makeTitle(5, { name: "Самый похожий" }),
    makeTitle(3, { kind: "tv", name: "Сериал с тем же номером" }),
    makeTitle(6, { kind: "tv", name: "Долгий", seasons: [makeSeason(1, 250), makeSeason(3, 2), makeSeason(4, 0)] }),
  ]);
}, 30_000);
afterAll(() => test?.pool.end());

const open = async (slug: string) => (await getTitle(test.db, slug))!;

describe("фильм", () => {
  it("отдаёт всё для страницы", async () => {
    expect(await open("bereg-2019")).toMatchObject({
      name: "Берег", kind: "movie", genres: ["Драма", "Фэнтези"], countries: ["США"], seasons: [], hasVideo: false,
    });
  });

  it("чужие, испорченные адреса и стёртые записи не открываются", async () => {
    const [purged] = await test.db.select({ slug: title.slug }).from(title).where(eq(title.tmdbId, 900));
    for (const slug of [purged.slug, "net-takogo", "", "\0", "%00", "'; drop table title; --", "BEREG-2019"]) {
      expect(await getTitle(test.db, slug), slug).toBeNull();
    }
  });

  it("части по порядку выхода, похожие по порядку источника и без частей", async () => {
    const { parts, similar } = await getRelated(test.db, await open("bereg-2019"));
    expect(parts.map((t) => t.name)).toEqual(["Берег 0", "Берег 2"]);
    expect(similar.map((t) => t.name)).toEqual(["Самый похожий", "Похожий"]);
  });

  it("без серии и похожих отдаёт пустые списки", async () => {
    expect(await getRelated(test.db, await open("samyy-pokhozhiy-2020"))).toEqual({ parts: [], similar: [] });
  });

  it("человек с двумя ролями в титрах один раз, режиссёр первым", async () => {
    const cast = await getCast(test.db, (await open("bereg-2019")).id);
    expect(cast.map(({ name, roles, character }) => ({ name, roles, character }))).toEqual([
      { name: "Иван Второй", roles: ["director", "actor"], character: "Смотритель" },
      { name: "Анна Первая", roles: ["actor"], character: "Мария" },
    ]);
  });
});

describe("сериал", () => {
  it("сезоны с числом серий, пустые не показываем", async () => {
    expect((await open("dolgiy-2020")).seasons).toEqual([{ number: 1, episodes: 250 }, { number: 3, episodes: 2 }]);
  });

  it("серии идут частями по сто", async () => {
    const { id } = await open("dolgiy-2020");
    const numbers = async (season: number, part: number) => (await getEpisodes(test.db, id, season, part)).map((e) => e.number);
    expect(await numbers(1, 1)).toEqual(Array.from({ length: 100 }, (_, i) => i + 1));
    expect(await numbers(1, 3)).toEqual(Array.from({ length: 50 }, (_, i) => i + 201));
    expect(await numbers(3, 1)).toEqual([1, 2]);
    expect(await numbers(2, 1)).toEqual([]);
  });

  it("видео одной серии считается", async () => {
    const [first] = await test.db.select({ id: episode.id }).from(episode).limit(1);
    await test.db.insert(videoSource).values({ episodeId: first.id, kind: "hls", url: "https://example.org/a.m3u8", license: "CC BY 3.0", licenseUrl: "https://example.org/license" });
    expect((await open("dolgiy-2020")).hasVideo).toBe(true);
  });
});

describe("человек", () => {
  it("роли по разделам, новые сверху", async () => {
    const person = await getPerson(test.db, "ivan-vtoroy-12");
    expect(person).toMatchObject({ name: "Иван Второй", photoPath: null });
    expect(person!.work.map(({ role, titles }) => [role, titles.map((t) => [t.name, t.character])])).toEqual([
      ["actor", [["Похожий", "Врач"], ["Берег", "Смотритель"]]],
      ["director", [["Берег", null]]],
    ]);
  });

  it("неизвестный адрес не открывается", async () => {
    for (const slug of ["net-takogo", "\0", "", "propavshiy-90"]) expect(await getPerson(test.db, slug), slug).toBeNull();
  });
});
