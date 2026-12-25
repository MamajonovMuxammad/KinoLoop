import type { Metadata } from "next";
import { Suspense } from "react";
import { watchMetadata, WatchSkeleton, WatchView } from "@/modules/player/ui";

export async function generateMetadata({ params }: PageProps<"/watch/[slug]">): Promise<Metadata> {
  return watchMetadata(params);
}

export default function WatchPage({ params }: PageProps<"/watch/[slug]">) {
  return (
    <Suspense fallback={<WatchSkeleton />}>
      <WatchView params={params} />
    </Suspense>
  );
}
