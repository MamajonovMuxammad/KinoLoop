import type { Transaction } from "@/db/client";
import { chunks, overwriteExcept, uniqueBy } from "@/db/helpers";
import { person } from "@/db/schema";
import { slugify } from "@/db/slugify";
import type { PersonInput } from "./types";

/** Добавляет или обновляет людей. Возвращает наши id по номерам источника. */
export async function savePeople(tx: Transaction, input: PersonInput[], fetchedAt: Date): Promise<Map<number, number>> {
  const ids = new Map<number, number>();
  // По порядку номеров, чтобы одновременные записи не ждали друг друга по кругу.
  const people = uniqueBy(input, (p) => p.tmdbId).toSorted((a, b) => a.tmdbId - b.tmdbId);
  for (const part of chunks(people)) {
    const rows = await tx
      .insert(person)
      .values(part.map((p) => ({ ...p, fetchedAt, slug: [slugify(p.name) || slugify(p.originalName) || "person", p.tmdbId].join("-") })))
      .onConflictDoUpdate({ target: person.tmdbId, set: overwriteExcept(person, ["id", "slug", "tmdbId"]) })
      .returning({ id: person.id, tmdbId: person.tmdbId });
    for (const row of rows) ids.set(row.tmdbId, row.id);
  }
  return ids;
}
