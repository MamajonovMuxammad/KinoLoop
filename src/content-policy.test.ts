import { expect, it } from "vitest";
import { contentPolicy } from "./content-policy";

const rule = (name: string) => contentPolicy(false).split("; ").find((part) => part.startsWith(`${name} `));

it("видео грузится только с разрешённых доменов", () => {
  expect(rule("media-src")).toContain("https://video.blender.org");
  expect(rule("connect-src")).toContain("https://video.blender.org");
  expect(contentPolicy(false)).not.toMatch(/\*|http:|unsafe-eval/);
  expect(rule("frame-src")).toBe("frame-src https://www.youtube-nocookie.com");
  expect(rule("frame-ancestors")).toBe("frame-ancestors 'none'");
});
