import type { Metadata } from "next";
import { Suspense } from "react";
import { preconnect } from "react-dom";
import { personMetadata, PersonSkeleton, PersonView } from "@/modules/people/ui";
import { IMAGE_HOST } from "@/ui/image-host";

export async function generateMetadata({ params }: PageProps<"/person/[slug]">): Promise<Metadata> {
  return personMetadata((await params).slug);
}

export default function PersonPage({ params }: PageProps<"/person/[slug]">) {
  preconnect(IMAGE_HOST);
  return (
    <Suspense fallback={<PersonSkeleton />}>
      <PersonView params={params} />
    </Suspense>
  );
}
