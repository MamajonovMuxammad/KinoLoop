import { expect, it } from "vitest";
import { titleJsonLd, toJsonLd } from "./json-ld";

const title = {
  slug: "tikhiy-bereg-2019", kind: "movie" as const, name: "Тихий берег", originalName: "Quiet Shore", overview: "Маяк.",
  releaseDate: "2019-05-04", minutes: 101, posterPath: "/p.jpg", genres: ["Драма"], countries: ["США"], seasons: [],
};
const cast = [
  { slug: "a-1", name: "Анна", photoPath: null, roles: ["actor" as const], character: null },
  { slug: "p-2", name: "Пётр", photoPath: null, roles: ["director" as const], character: null },
];

it("описывает фильм без чужой оценки", () => {
  expect(titleJsonLd(title, cast, "https://example.org")).toEqual({
    "@context": "https://schema.org", "@type": "Movie", url: "https://example.org/title/tikhiy-bereg-2019",
    name: "Тихий берег", alternateName: "Quiet Shore", description: "Маяк.", image: "https://image.tmdb.org/t/p/w780/p.jpg",
    datePublished: "2019-05-04", duration: "PT101M", genre: ["Драма"],
    countryOfOrigin: [{ "@type": "Country", name: "США" }],
    actor: [{ "@type": "Person", name: "Анна", url: "https://example.org/person/a-1" }],
    director: [{ "@type": "Person", name: "Пётр", url: "https://example.org/person/p-2" }],
  });
});

it("у сериала число сезонов вместо длительности", () => {
  const data = titleJsonLd({ ...title, kind: "tv", seasons: [{ number: 1, episodes: 3 }] }, [], "https://example.org");
  expect(data).toMatchObject({ "@type": "TVSeries", numberOfSeasons: 1 });
  expect(JSON.parse(JSON.stringify(data))).not.toHaveProperty("duration");
});

it("текст из данных не может закрыть тег script", () => {
  expect(toJsonLd({ name: "</script><b>" })).toBe('{"name":"\\u003c/script>\\u003cb>"}');
});
