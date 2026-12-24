import { describe, expect, it } from "vitest";
import { normalizeSearch } from "./search-text";
import { makeSlug, slugify } from "./slug";

describe("slugify", () => {
  it.each([
    ["Бойцовский клуб", "boytsovskiy-klub"],
    ["Ещё щёголь: объём!", "eshche-shchegol-obem"],
    ["Amélie", "amelie"],
    ["千と千尋", ""],
  ])("%s", (text, slug) => expect(slugify(text)).toBe(slug));
});

describe("makeSlug", () => {
  const film = { kind: "movie", tmdbId: 5, name: "Берег", originalName: "Shore", year: 2019 } as const;

  it("название и год", () => expect(makeSlug(film, new Set())).toBe("bereg-2019"));
  it("занятый адрес получает номер, а затем и вид", () => {
    expect(makeSlug(film, new Set(["bereg-2019"]))).toBe("bereg-2019-5");
    expect(makeSlug(film, new Set(["bereg-2019", "bereg-2019-5"]))).toBe("bereg-2019-movie-5");
  });
  it("без букв, которые умеем писать, берёт оригинал или номер", () => {
    expect(makeSlug({ ...film, name: "千と千尋" }, new Set())).toBe("shore-2019");
    expect(makeSlug({ ...film, name: "千", originalName: "千", year: null }, new Set())).toBe("movie-5");
  });
});

it("поиск не различает регистр, «ё» и знаки", () => {
  expect(normalizeSearch("  Ёлки-2: ВСЁ! ")).toBe("елки 2 все");
});
