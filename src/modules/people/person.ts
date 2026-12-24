import { and, asc, eq, isNotNull, sql } from "drizzle-orm";
import type { Database } from "@/db/client";
import type { CreditRole } from "@/db/enums";
import { credit, person, title } from "@/db/schema";

/** Порядок разделов на странице человека. */
const roleOrder: CreditRole[] = ["actor", "director", "creator"];

/** Люди фильма: сначала режиссёры и создатели, затем актёры. Каждый один раз, со всеми своими ролями. */
export async function getCast(db: Database, titleId: number) {
  const rows = await db
    .select({ slug: person.slug, name: person.name, photoPath: person.photoPath, role: credit.role, character: credit.character })
    .from(credit)
    .innerJoin(person, eq(person.id, credit.personId))
    .where(eq(credit.titleId, titleId))
    .orderBy(sql`${credit.role} = 'actor'`, asc(credit.position), asc(person.id));

  const members = new Map<string, Omit<(typeof rows)[number], "role"> & { roles: CreditRole[] }>();
  for (const { role, ...row } of rows) {
    const known = members.get(row.slug);
    if (!known) members.set(row.slug, { ...row, roles: [role] });
    else members.set(row.slug, { ...known, roles: [...known.roles, role], character: known.character ?? row.character });
  }
  return [...members.values()];
}

export type CastMember = Awaited<ReturnType<typeof getCast>>[number];

/** Человек и его работы по ролям, новые сверху. null: такой страницы нет. */
export async function getPerson(db: Database, slug: string) {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const [found] = await db
    .select({ id: person.id, slug: person.slug, name: person.name, originalName: person.originalName, photoPath: person.photoPath })
    .from(person)
    .where(eq(person.slug, slug));
  if (!found) return null;

  const rows = await db
    .select({
      role: credit.role,
      character: credit.character,
      id: title.id,
      slug: title.slug,
      name: sql<string>`${title.name}`,
      year: title.year,
      posterPath: title.posterPath,
    })
    .from(credit)
    .innerJoin(title, eq(title.id, credit.titleId))
    .where(and(eq(credit.personId, found.id), isNotNull(title.fetchedAt)))
    .orderBy(sql`${title.releaseDate} desc nulls last`, asc(title.id));

  const work = roleOrder.flatMap((role) => {
    const titles = rows.filter((row) => row.role === role);
    return titles.length ? [{ role, titles }] : [];
  });
  return { ...found, work };
}
