import { getTableColumns, sql, type SQL } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";

export const uniqueBy = <T, K>(items: T[], key: (item: T) => K): T[] => [
  ...new Map(items.map((item) => [key(item), item])).values(),
];

/** PostgreSQL принимает до 65 535 значений в запросе, поэтому большие вставки делим. */
export function chunks<T>(items: T[], size = 1000): T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));
}

/** Для on conflict: взять новые значения всех столбцов, кроме постоянных. */
export function overwriteExcept(table: PgTable, permanent: string[]): Record<string, SQL> {
  return Object.fromEntries(
    Object.entries(getTableColumns(table))
      .filter(([key]) => !permanent.includes(key))
      .map(([key, column]) => [key, sql.raw(`excluded."${column.name}"`)]),
  );
}

/** Список номеров одним параметром. */
export const intArray = (ids: number[]) => sql`${sql.param(ids)}::int[]`;
