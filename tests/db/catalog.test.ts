import { count, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { credit, episode, genre, person, season, title, titleGenre, videoSource } from "@/db/schema";
import { purgeStale, saveTitles } from "@/modules/catalog";
import { createTestDb } from "../support/db";
import { makeCredit, makeSeason, makeTitle, TRUNCATE } from "../support/title";

let test: Awaited<ReturnType<typeof createTestDb>>;
beforeAll(async () => {
  test = await createTestDb();
}, 30_000);
afterAll(() => test?.pool.end());
beforeEach(() => test.pool.query(TRUNCATE));

const total = async (table: typeof title | typeof episode | typeof person | typeof credit) =>
  (await test.db.select({ n: count() }).from(table))[0].n;
const drama = { id: 18, slug: "drama", name: "Драма" };
const comedy = { id: 35, slug: "komediya", name: "Комедия" };

describe("сохранение", () => {
  it("обновление не меняет id, адрес и серии, а жанры и титры заменяет", async () => {
    const show = { kind: "tv" as const, seasons: [makeSeason(1, 3)], genres: [drama], credits: [makeCredit(1, "Анна")] };
    await saveTitles(test.db, [makeTitle(1, show)]);
    const [before] = await test.db.select().from(title);
    const episodes = await test.db.select().from(episode).orderBy(episode.id);

    await saveTitles(test.db, [makeTitle(1, { ...show, name: "Новое имя", seasons: [makeSeason(1, 4)], genres: [comedy], credits: [makeCredit(2, "Борис", "creator")] })]);
    const rows = await test.db.select().from(title);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: before.id, slug: before.slug, name: "Новое имя", searchText: "новое имя film 1" });
    const after = await test.db.select().from(episode).orderBy(episode.id);
    expect(after.slice(0, 3).map((e) => e.id)).toEqual(episodes.map((e) => e.id));
    expect(after).toHaveLength(4);
    expect(await test.db.select({ name: genre.name }).from(titleGenre).innerJoin(genre, eq(genre.id, titleGenre.genreId))).toEqual([{ name: "Комедия" }]);
    expect(await test.db.select({ role: credit.role }).from(credit)).toEqual([{ role: "creator" }]);
  });

  it("одинаковые названия и год получают разные адреса, фильм и сериал с одним номером не путаются", async () => {
    const same = { name: "Берег", year: 2019 };
    await saveTitles(test.db, [makeTitle(1, same), makeTitle(2, same)]);
    await saveTitles(test.db, [makeTitle(2, { ...same, kind: "tv" }), makeTitle(1, same)]);
    const rows = await test.db.select({ slug: title.slug }).from(title).orderBy(title.id);
    expect(rows.map((r) => r.slug)).toEqual(["bereg-2019", "bereg-2019-2", "bereg-2019-tv-2"]);
  });

  it("сериал на тысячи серий сохраняется", async () => {
    await saveTitles(test.db, [makeTitle(1, { kind: "tv", seasons: Array.from({ length: 12 }, (_, i) => makeSeason(i + 1, 1000)) })]);
    expect(await total(episode)).toBe(12_000);
  });

  it("пропавшие у источника серии удаляет, но серию с видео оставляет", async () => {
    const show = (episodes: number) => makeTitle(1, { kind: "tv", seasons: [makeSeason(1, episodes)] });
    await saveTitles(test.db, [show(4)]);
    const [last] = await test.db.select().from(episode).where(eq(episode.number, 4));
    await test.db.insert(videoSource).values({ episodeId: last.id, kind: "hls", url: "https://example.com/v.m3u8", license: "CC BY 3.0", licenseUrl: "https://example.com/l" });
    await saveTitles(test.db, [show(2)]);
    expect((await test.db.select({ n: episode.number }).from(episode).orderBy(episode.number)).map((e) => e.n)).toEqual([1, 2, 4]);
  });

  it("ошибка в одной записи отменяет всю пачку", async () => {
    await expect(saveTitles(test.db, [makeTitle(1), makeTitle(2, { seasons: [makeSeason(0, 1)] })])).rejects.toThrow();
    expect(await total(title)).toBe(0);
  });

  it("одного человека в разных фильмах хранит один раз, тёзкам даёт разные адреса", async () => {
    await saveTitles(test.db, [makeTitle(1, { credits: [makeCredit(7, "Анна Первая"), makeCredit(8, "Анна Первая")] }), makeTitle(2, { credits: [makeCredit(7, "Анна Первая")] })]);
    expect((await test.db.select({ slug: person.slug }).from(person).orderBy(person.tmdbId)).map((p) => p.slug)).toEqual(["anna-pervaya-7", "anna-pervaya-8"]);
    expect(await total(credit)).toBe(3);
  });
});

describe("срок хранения", () => {
  const old = new Date("2026-01-01");
  const edge = new Date("2026-06-01");

  it("стирает устаревшее, но id, адрес, номер и видео остаются", async () => {
    await saveTitles(test.db, [makeTitle(1, { kind: "tv", overview: "Текст", posterPath: "/p.jpg", stills: ["/s.jpg"], genres: [drama], credits: [makeCredit(1, "Анна")], collection: { id: 5, name: "Серия" }, seasons: [makeSeason(1, 2)] })], old);
    await saveTitles(test.db, [makeTitle(2, { credits: [makeCredit(2, "Борис")] })], new Date("2026-07-01"));
    const [first] = await test.db.select().from(episode).limit(1);
    await test.db.insert(videoSource).values({ episodeId: first.id, kind: "mp4", url: "https://example.com/v.mp4", license: "CC0", licenseUrl: "https://example.com/l" });

    expect(await purgeStale(test.db, edge)).toBe(1);
    const [stale, fresh] = await test.db.select().from(title).orderBy(title.id);
    expect(stale).toMatchObject({ id: 1, slug: "film-1-2020", tmdbId: 1, name: null, originalName: null, overview: null, posterPath: null, stills: [], searchText: "", collectionId: null, fetchedAt: null });
    expect(fresh.name).toBe("Фильм 2");
    expect((await test.db.select().from(person)).map((p) => p.name)).toEqual(["Борис"]);
    expect((await test.db.select().from(episode)).map((e) => e.name)).toEqual([null, null]);
    expect((await test.db.select().from(season))[0].name).toBeNull();
    expect(await test.db.select().from(videoSource)).toHaveLength(1);
  });

  it("стёртая запись оживает при новом импорте с прежним адресом", async () => {
    await saveTitles(test.db, [makeTitle(1)], old);
    await purgeStale(test.db, edge);
    await saveTitles(test.db, [makeTitle(1, { name: "Другое имя" })]);
    expect(await test.db.select().from(title)).toMatchObject([{ id: 1, slug: "film-1-2020", name: "Другое имя" }]);
  });
});

describe("видео", () => {
  const video = { kind: "hls" as const, url: "https://example.com/v.m3u8", license: "CC BY 3.0", licenseUrl: "https://example.com/license" };
  beforeEach(() => saveTitles(test.db, [makeTitle(1, { kind: "tv", seasons: [makeSeason(1, 1)] })]));

  it("с лицензией и ссылкой сохраняется", async () => {
    await test.db.insert(videoSource).values({ ...video, titleId: 1 });
    expect(await test.db.select().from(videoSource)).toMatchObject([{ titleId: 1, isTest: false }]);
  });

  it.each([
    ["без лицензии", { license: null }],
    ["с пустой лицензией", { license: "  " }],
    ["без ссылки на лицензию", { licenseUrl: null }],
    ["со ссылкой не на сайт", { licenseUrl: "есть" }],
    ["с адресом без https", { url: "http://example.com/v.m3u8" }],
    ["ни к чему не привязанное", { titleId: null }],
    ["привязанное сразу к фильму и серии", { episodeId: 1 }],
  ])("%s не сохраняется", async (_, wrong) => {
    const row = { ...video, titleId: 1, ...wrong } as typeof videoSource.$inferInsert;
    await expect(test.db.insert(videoSource).values(row)).rejects.toThrow();
  });
});
