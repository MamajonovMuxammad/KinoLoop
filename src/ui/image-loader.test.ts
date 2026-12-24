import { expect, it } from "vitest";
import imageLoader from "./image-loader";

it("собирает адрес картинки нужной ширины", () => {
  expect(imageLoader({ src: "/abc.jpg", width: 342 })).toBe("https://image.tmdb.org/t/p/w342/abc.jpg");
});
