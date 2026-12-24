import { Suspense } from "react";
import { getDb } from "@/db/client";
import { catalogHref, parseFilters } from "../filters";
import { getFilterOptions } from "../search";
import { CatalogControls } from "./catalog-controls";
import { CatalogResults } from "./catalog-results";
import { GridSkeleton } from "./catalog-skeleton";

export async function CatalogView({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = parseFilters(await searchParams);
  const options = await getFilterOptions(getDb());

  return (
    <>
      <CatalogControls filters={filters} options={options} />
      {/* Ключ без номера страницы: «Показать ещё» дополняет сетку, а не прячет её под каркас. */}
      <Suspense key={catalogHref({ ...filters, page: 1 })} fallback={<GridSkeleton />}>
        <CatalogResults filters={filters} options={options} />
      </Suspense>
    </>
  );
}
