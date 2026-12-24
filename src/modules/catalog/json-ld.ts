import type { CastMember } from "@/modules/people";
import { IMAGE_HOST } from "@/ui/image-host";
import type { TitlePage } from "./title";

type Described = Pick<
  TitlePage,
  "slug" | "kind" | "name" | "originalName" | "overview" | "releaseDate" | "minutes" | "posterPath" | "genres" | "countries" | "seasons"
>;

/** Описание для поисковиков. Оценку не пишем: выдавать чужую за свою запрещают правила Google. */
export function titleJsonLd(title: Described, cast: CastMember[], siteUrl: string) {
  const people = (role: CastMember["roles"][number]) => {
    const found = cast.filter((person) => person.roles.includes(role));
    return found.length ? found.map(({ name, slug }) => ({ "@type": "Person", name, url: `${siteUrl}/person/${slug}` })) : undefined;
  };
  const isMovie = title.kind === "movie";
  return {
    "@context": "https://schema.org",
    "@type": isMovie ? "Movie" : "TVSeries",
    url: `${siteUrl}/title/${title.slug}`,
    name: title.name,
    alternateName: title.originalName === title.name ? undefined : title.originalName,
    description: title.overview ?? undefined,
    image: title.posterPath ? `${IMAGE_HOST}/t/p/w780${title.posterPath}` : undefined,
    datePublished: title.releaseDate ?? undefined,
    duration: isMovie && title.minutes ? `PT${title.minutes}M` : undefined,
    numberOfSeasons: isMovie ? undefined : title.seasons.length,
    genre: title.genres,
    countryOfOrigin: title.countries.map((name) => ({ "@type": "Country", name })),
    actor: people("actor"),
    director: people("director"),
    creator: people("creator"),
  };
}

/** Знак «<» в тексте не должен закрыть тег script. */
export const toJsonLd = (data: object) => JSON.stringify(data).replaceAll("<", "\\u003c");
