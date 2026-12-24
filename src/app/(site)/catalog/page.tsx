import type { Metadata } from "next";
import { Suspense } from "react";
import { preconnect } from "react-dom";
import { CatalogSkeleton, CatalogView } from "@/modules/catalog/ui";
import { IMAGE_HOST } from "@/ui/image-host";

export const metadata: Metadata = { title: "Каталог" };

export default function CatalogPage({ searchParams }: PageProps<"/catalog">) {
  // Соединение открываем заранее, чтобы первые постеры появились быстрее.
  preconnect(IMAGE_HOST);
  return (
    <>
      <h1 className="text-page">Каталог</h1>
      <Suspense fallback={<CatalogSkeleton />}>
        <CatalogView searchParams={searchParams} />
      </Suspense>
    </>
  );
}
