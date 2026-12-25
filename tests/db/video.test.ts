import { asc, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { title, videoSource } from "@/db/schema";
import { purgeStale, saveTitles } from "@/modules/catalog";
import { getTitleVideo, getWatch, replaceVideos, type VideoInput } from "@/modules/video";
import { createTestDb } from "../support/db";
import { makeSeason, makeTitle } from "../support/title";

const file = (name: string, more: Partial<VideoInput["sources"][number]> = {}) => ({
  kind: "mp4" as const, url: `https://video.blender.org/test/${name}.mp4`, license: "CC BY 3.0, Автор", licenseUrl: "https://example.org/license", ...more,
});
const film: VideoInput = { kind: "movie", tmdbId: 1, sources: [file("film")] };
const part = (season: number, number: number): VideoInput => ({ kind: "tv", tmdbId: 1, episode: { season, number }, sources: [file(`s${season}e${number}`)] });

let test: Awaited<ReturnType<typeof createTestDb>>;
beforeAll(async () => {
  test = await createTestDb();
  await saveTitles(test.db, [makeTitle(9, { name: "Стёртый" })], new Date("2020-01-01"));
  await purgeStale(test.db, new Date("2020-02-01"));
  await saveTitles(test.db, [
    makeTitle(1, { name: "Берег", backdropPath: "/b.jpg" }),
    makeTitle(2, { name: "Без видео" }),
    makeTitle(1, { kind: "tv", name: "Долгий", seasons: [makeSeason(1, 12), makeSeason(2, 3)] }),
  ]);
}, 30_000);
afterAll(() => test?.pool.end());
beforeEach(() => test.db.delete(videoSource));

describe("сохранение", () => {
  it("повторный запуск без дублей, убранное из списка исчезает", async () => {
    await replaceVideos(test.db, [film, part(1, 1)]);
    expect(await replaceVideos(test.db, [film, part(1, 1)])).toEqual({ saved: 2, missing: [] });
    expect(await test.db.$count(videoSource)).toBe(2);
    await replaceVideos(test.db, [part(1, 1)]);
    expect((await getWatch(test.db, "bereg-2020", null))!.videos).toEqual([]);
  });

  it("порядок источников как в списке", async () => {
    await replaceVideos(test.db, [{ ...film, sources: [file("b", { height: 720 }), file("a", { height: 480 })] }]);
    const rows = await test.db.select({ url: videoSource.url }).from(videoSource).orderBy(asc(videoSource.position));
    expect(rows.map((row) => row.url)).toEqual([file("b").url, file("a").url]);
  });

  it("фильма или серии нет в каталоге: сообщает, остальное сохраняет", async () => {
    const lost = [{ ...film, tmdbId: 777 }, part(5, 1)];
    expect(await replaceVideos(test.db, [...lost, film])).toEqual({ saved: 1, missing: lost });
  });

  it.each([
    ["без лицензии", { license: " " }],
    ["без ссылки на лицензию", { licenseUrl: "" }],
    ["ссылка не https", { licenseUrl: "http://example.org" }],
    ["чужой домен", { url: "https://pirate.example/film.mp4" }],
    ["похожий домен", { url: "https://video.blender.org.pirate.example/film.mp4" }],
    ["не https", { url: "http://video.blender.org/film.mp4" }],
    ["YouTube как файл", { url: "https://www.youtube.com/watch?v=UkkJZweYaLI" }],
    ["YouTube без номера ролика", { kind: "youtube" as const, url: "https://www.youtube.com/@channel" }],
    ["субтитры с чужого сайта", { subtitles: [{ lang: "ru", label: "Русские", url: "https://example.org/a.vtt" }] }],
  ])("не сохраняет: %s, и прежний список остаётся", async (_, wrong) => {
    await replaceVideos(test.db, [film]);
    await expect(replaceVideos(test.db, [{ ...film, sources: [file("new", wrong)] }])).rejects.toThrow("video");
    expect((await getWatch(test.db, "bereg-2020", null))!.videos[0].url).toBe(film.sources[0].url);
  });

  it("сама база тоже не примет видео без основания", async () => {
    const [{ id }] = await test.db.select({ id: title.id }).from(title).where(eq(title.name, "Берег"));
    await expect(test.db.insert(videoSource).values({ titleId: id, kind: "mp4", url: film.sources[0].url, license: "", licenseUrl: "https://a.org/b" })).rejects.toThrow();
  });
});

describe("просмотр", () => {
  beforeEach(() => replaceVideos(test.db, [film, part(2, 1), part(1, 10), part(1, 2)]));

  it("фильм", async () => {
    expect(await getWatch(test.db, "bereg-2020", null)).toMatchObject({
      name: "Берег", kind: "movie", backdropPath: "/b.jpg", episode: null, episodes: [],
      videos: [{ kind: "mp4", url: film.sources[0].url, license: "CC BY 3.0, Автор", isTest: false }],
    });
  });

  it("серия: только серии с видео, по порядку и через границу сезона", async () => {
    const watch = await getWatch(test.db, "dolgiy-2020", { season: 1, number: 10 });
    expect(watch!.episodes.map(({ season, number }) => [season, number])).toEqual([[1, 2], [1, 10], [2, 1]]);
    expect(watch!.episode).toEqual({ code: "s1e10", season: 1, number: 10, name: "Серия 10" });
    expect(watch!.videos.map((video) => video.url)).toEqual([part(1, 10).sources[0].url]);
  });

  it("сериал без номера серии: видео нет, список серий есть", async () => {
    expect(await getWatch(test.db, "dolgiy-2020", null)).toMatchObject({ episode: null, videos: [], episodes: { length: 3 } });
  });

  it("чего нет, то не открывается", async () => {
    const [purged] = await test.db.select({ slug: title.slug }).from(title).where(eq(title.tmdbId, 9));
    for (const slug of [purged.slug, "net-takogo", "", "\0", "BEREG-2020"]) expect(await getWatch(test.db, slug, null), slug).toBeNull();
    expect(await getWatch(test.db, "dolgiy-2020", { season: 1, number: 1 }), "серия без видео").toBeNull();
    expect(await getWatch(test.db, "bereg-2020", { season: 1, number: 1 }), "серия у фильма").toBeNull();
  });

  it("сведения для страницы фильма", async () => {
    const idOf = async (slug: string) => (await getWatch(test.db, slug, null))!.id;
    expect(await getTitleVideo(test.db, await idOf("bez-video-2020"))).toEqual({ available: false, isTest: false, episodes: [], licenses: [] });
    expect(await getTitleVideo(test.db, await idOf("dolgiy-2020"))).toEqual({
      available: true, isTest: false, episodes: ["s1e2", "s1e10", "s2e1"], licenses: [{ text: "CC BY 3.0, Автор", url: "https://example.org/license" }],
    });
  });
});
