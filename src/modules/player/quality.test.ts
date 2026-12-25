import { expect, it } from "vitest";
import { pickHeight } from "./quality";

it("подходящая высота кадра", () => {
  const heights = [1080, 720, 480];
  expect(pickHeight(heights, null, 1440), "больше 1080 без просьбы не берём").toBe(1080);
  expect(pickHeight([2160, 1080, 480], null, 2160)).toBe(1080);
  expect(pickHeight(heights, null, 700)).toBe(720);
  expect(pickHeight(heights, null, 300)).toBe(480);
  expect(pickHeight(heights, 480, 1440), "выбор человека важнее").toBe(480);
  expect(pickHeight(heights, 360, 1440), "такого нет, берём ближайшее").toBe(480);
  expect(pickHeight([2160, 720], null, 1440)).toBe(720);
  expect(pickHeight([2160], null, 700)).toBe(2160);
  expect(pickHeight([], null, 700)).toBeNull();
});
