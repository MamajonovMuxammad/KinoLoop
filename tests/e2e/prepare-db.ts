import { saveTitles, type TitleInput } from "@/modules/catalog";
import { replaceVideos, type VideoInput } from "@/modules/video";
import { demoTitles } from "../../scripts/demo-data";
import { createTestDb } from "../support/db";
import { makeCredit, makeSeason, makeTitle } from "../support/title";

async function main() {
  const { db, pool } = await createTestDb("kinoloop_e2e");
  // До 60 записей, чтобы проверить «Показать ещё».
  const fillers = Array.from({ length: 42 }, (_, i) =>
    makeTitle(900_000 + i, { name: `Проба ${i + 1}`, originalName: `Filler ${i + 1}`, year: 1990, releaseDate: "1990-01-01", rating: 5, votes: 500, popularity: 0 }),
  );
  // Одна запись с постером. Саму картинку подставляют тесты, в сеть они не ходят.
  fillers[0].posterPath = "/poster.png";
  const shores = { id: 1, name: "Берег" };
  Object.assign(fillers[1], {
    name: "Тихий берег", originalName: "Quiet Shore", overview: "Смотритель маяка находит письмо.", rating: 7.36, votes: 1200, minutes: 101,
    ageLabel: "PG-13", ageCountry: "US", ageMin: 13, posterPath: "/poster.png", backdropPath: "/back.png", stills: ["/a.png", "/b.png", "/c.png", "/d.png", "/e.png", "/f.png"],
    trailerKey: "test-trailer", collection: shores, similarTmdbIds: [900_003, 900_002, 900_004, 900_005, 900_006, 900_007, 900_008, 900_009, 900_010],
    credits: [
      { ...makeCredit(1, "Пётр Третий", "director") },
      { ...makeCredit(1, "Пётр Третий"), character: "Смотритель", position: 1 },
      ...Array.from({ length: 14 }, (_, i) => ({ ...makeCredit(i + 2, `Актёр Номер${i + 1}`), character: `Роль ${i + 1}`, position: i + 2 })),
    ],
  } satisfies Partial<TitleInput>);
  Object.assign(fillers[2], { name: "Тихий берег 2", originalName: "Quiet Shore 2", collection: shores, posterPath: "/poster.png" });
  Object.assign(fillers[3], { name: `Очень длинное название ${"про всё на свете ".repeat(12)}и Рентгеноэлектрокардиографическийаппарат`, overview: "Длинно. ".repeat(150) });
  Object.assign(fillers[4], { name: "Поток" });
  Object.assign(fillers[5], { name: "Ролик" });
  // Сериалы с длинным сезоном и с большим числом сезонов.
  const shows = demoTitles.map((item) => {
    if (item.name === "Игра в кальмара") return { ...item, seasons: [makeSeason(1, 250), makeSeason(2, 3)] };
    if (item.name === "Во все тяжкие") return { ...item, seasons: Array.from({ length: 12 }, (_, i) => makeSeason(i + 1, 2)) };
    return item;
  });
  await saveTitles(db, [...shows, ...fillers]);
  // Адреса подставные, файлы отдаёт tests/support/page.ts.
  const video = (file: string, more = {}) => ({
    kind: "mp4" as const, url: `https://video.blender.org/test/${file}`, license: "CC BY 3.0, Автор", licenseUrl: "https://example.org/license", ...more,
  });
  const idOf = (name: string) => [...shows, ...fillers].find((item) => item.name === name)!.tmdbId;
  const part = (season: number, number: number, more = {}): VideoInput => ({
    kind: "tv", tmdbId: idOf("Во все тяжкие"), episode: { season, number }, sources: [video("clip.mp4", { isTest: true, ...more })],
  });
  const { missing } = await replaceVideos(db, [
    {
      kind: "movie", tmdbId: idOf("Синтел"),
      sources: [720, 480].map((height) =>
        video(`clip-${height}.mp4`, { height, subtitles: [{ lang: "ru", label: "Русские", url: "/subtitles/tears-of-steel.ru.vtt" }] }),
      ),
    },
    { kind: "movie", tmdbId: idOf("Поток"), sources: [video("hls/master.m3u8", { kind: "hls" })] },
    { kind: "movie", tmdbId: idOf("Ролик"), sources: [video("", { kind: "youtube", url: "https://www.youtube.com/watch?v=UkkJZweYaLI" })] },
    part(1, 1), part(1, 2, { intro: [5, 20] }), part(2, 1),
  ]);
  if (missing.length) throw new Error("Видео для тестов не к чему привязать");
  await pool.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
