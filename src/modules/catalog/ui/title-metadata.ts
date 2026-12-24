import type { Metadata } from "next";
import { IMAGE_HOST } from "@/ui/image-host";
import { loadTitle } from "./load";

const MAX_DESCRIPTION = 200;

export async function titleMetadata(slug: string): Promise<Metadata> {
  // Если база молчит, об этом скажет сама страница.
  const title = await loadTitle(slug).catch(() => undefined);
  if (title === undefined) return {};
  if (!title) return { title: "Страница не найдена" };

  const name = title.year ? `${title.name} (${title.year})` : title.name;
  const about = title.overview ?? `${name}: описание, актёры, трейлер и похожие.`;
  const description = about.length > MAX_DESCRIPTION ? `${about.slice(0, MAX_DESCRIPTION).replace(/\s+\S*$/, "")}…` : about;
  const url = `/title/${title.slug}`;
  const image = title.backdropPath ?? title.posterPath;
  return {
    title: name,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: title.kind === "movie" ? "video.movie" : "video.tv_show",
      title: name, description, url, siteName: "KinoLoop", locale: "ru_RU",
      images: image ? [`${IMAGE_HOST}/t/p/w1280${image}`] : undefined,
    },
    twitter: { card: "summary_large_image" },
  };
}
