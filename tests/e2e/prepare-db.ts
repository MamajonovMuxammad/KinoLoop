import { eq } from "drizzle-orm";
import { title, videoSource } from "@/db/schema";
import { saveTitles } from "@/modules/catalog";
import { demoTitles } from "../../scripts/demo-data";
import { createTestDb } from "../support/db";
import { makeTitle } from "../support/title";

async function main() {
  const { db, pool } = await createTestDb("kinoloop_e2e");
  // До 60 записей, чтобы проверить «Показать ещё».
  const fillers = Array.from({ length: 42 }, (_, i) =>
    makeTitle(900_000 + i, { name: `Проба ${i + 1}`, originalName: `Filler ${i + 1}`, year: 1990, releaseDate: "1990-01-01", rating: 5, votes: 500, popularity: 0 }),
  );
  // Одна запись с постером. Саму картинку подставляют тесты, в сеть они не ходят.
  fillers[0].posterPath = "/poster.png";
  await saveTitles(db, [...demoTitles, ...fillers]);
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
