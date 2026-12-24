import type { Metadata } from "next";
import { IMAGE_HOST } from "@/ui/image-host";
import { loadPerson } from "./load";

export async function personMetadata(slug: string): Promise<Metadata> {
  // Если база молчит, об этом скажет сама страница.
  const person = await loadPerson(slug).catch(() => undefined);
  if (person === undefined) return {};
  if (!person) return { title: "Страница не найдена" };

  const known = [...new Set(person.work.flatMap(({ titles }) => titles.map((title) => title.name)))].slice(0, 3);
  const description = known.length ? `${person.name}: фильмы и сериалы, среди них «${known.join("», «")}».` : person.name;
  const url = `/person/${person.slug}`;
  return {
    title: person.name,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "profile", title: person.name, description, url, siteName: "KinoLoop", locale: "ru_RU",
      images: person.photoPath ? [`${IMAGE_HOST}/t/p/w500${person.photoPath}`] : undefined,
    },
  };
}
