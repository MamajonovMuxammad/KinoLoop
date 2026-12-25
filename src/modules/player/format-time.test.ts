import { expect, it } from "vitest";
import { formatTime, spokenTime } from "./format-time";

it("время на полосе", () => {
  expect([0, 9.9, 65, 2530, 3600, 8352].map(formatTime)).toEqual(["0:00", "0:09", "1:05", "42:10", "1:00:00", "2:19:12"]);
  expect([NaN, Infinity, -3].map(formatTime)).toEqual(["0:00", "0:00", "0:00"]);
});

it("время для чтения вслух", () => {
  expect([0, 61, 3725].map(spokenTime)).toEqual(["0 секунд", "1 минута 1 секунда", "1 час 2 минуты 5 секунд"]);
});
