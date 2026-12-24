import { isNotNull, sql } from "drizzle-orm";
import { title } from "@/db/schema";

/** Что нужно карточке в любом списке. */
export const card = {
  id: title.id,
  slug: title.slug,
  kind: title.kind,
  // У записи с данными название есть всегда, это проверяет база.
  name: sql<string>`${title.name}`,
  year: title.year,
  posterPath: title.posterPath,
};

/** Записи, данные которых стёрты по сроку, не показываем. */
export const isShown = isNotNull(title.fetchedAt);
