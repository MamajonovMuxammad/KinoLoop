import type { Metadata } from "next";
import { Suspense } from "react";
import { preconnect } from "react-dom";
import { titleMetadata, TitleSkeleton, TitleView } from "@/modules/catalog/ui";
import { IMAGE_HOST } from "@/ui/image-host";

export async function generateMetadata({ params }: PageProps<"/title/[slug]">): Promise<Metadata> {
  return titleMetadata((await params).slug);
}

export default function TitlePage({ params, searchParams }: PageProps<"/title/[slug]">) {
  preconnect(IMAGE_HOST);
  return (
    <Suspense fallback={<TitleSkeleton />}>
      <TitleView params={params} searchParams={searchParams} />
    </Suspense>
  );
}
