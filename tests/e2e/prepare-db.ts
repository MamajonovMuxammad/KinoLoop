import { eq } from "drizzle-orm";
import { title, videoSource } from "@/db/schema";
import { saveTitles, type TitleInput } from "@/modules/catalog";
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
  // Сериалы с длинным сезоном и с большим числом сезонов.
  const shows = demoTitles.map((item) => {
    if (item.name === "Игра в кальмара") return { ...item, seasons: [makeSeason(1, 250), makeSeason(2, 3)] };
    if (item.name === "Во все тяжкие") return { ...item, seasons: Array.from({ length: 12 }, (_, i) => makeSeason(i + 1, 2)) };
    return item;
  });
  await saveTitles(db, [...shows, ...fillers]);
  const [sintel] = await db.select({ id: title.id }).from(title).where(eq(title.name, "Синтел"));
  await db.insert(videoSource).values({
    titleId: sintel.id, kind: "mp4", url: "https://media.w3.org/2010/05/sintel/trailer.mp4", isTest: true,
    license: "CC BY 3.0, Blender Foundation", licenseUrl: "https://creativecommons.org/licenses/by/3.0/",
  });
  await pool.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
