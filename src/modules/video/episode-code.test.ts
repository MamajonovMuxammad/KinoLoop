import { expect, it } from "vitest";
import { episodeCode, parseEpisodeCode } from "./episode-code";

it("номер серии в адресе", () => {
  expect(episodeCode({ season: 1, number: 5 })).toBe("s1e5");
  expect(parseEpisodeCode("s12e105")).toEqual({ season: 12, number: 105 });
  for (const wrong of ["", "s1", "S1E5", "s01e5", "s1e05", "s1e5x", "s-1e5", "s1e99999999999"]) expect(parseEpisodeCode(wrong), wrong).toBeNull();
});
