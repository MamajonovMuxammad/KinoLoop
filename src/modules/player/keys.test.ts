import { expect, it } from "vitest";
import { keyAction } from "./keys";

const press = (code: string, more: Partial<KeyboardEvent> = {}) => keyAction({ code, ctrlKey: false, altKey: false, metaKey: false, shiftKey: false, ...more });

it("клавиши по месту на клавиатуре", () => {
  expect(press("Space")).toEqual({ type: "toggle" });
  expect(press("KeyK")).toEqual({ type: "toggle" });
  expect([press("ArrowLeft"), press("KeyJ")]).toEqual([{ type: "skip", by: -10 }, { type: "skip", by: -10 }]);
  expect([press("ArrowRight"), press("KeyL")]).toEqual([{ type: "skip", by: 10 }, { type: "skip", by: 10 }]);
  expect([press("ArrowUp"), press("ArrowDown")]).toEqual([{ type: "volume", by: 0.1 }, { type: "volume", by: -0.1 }]);
  expect(["KeyF", "KeyM", "KeyC", "KeyN"].map((code) => press(code)?.type)).toEqual(["fullscreen", "mute", "subtitles", "next"]);
  expect([press("Digit0"), press("Digit7"), press("Numpad9")]).toEqual([{ type: "jump", to: 0 }, { type: "jump", to: 0.7 }, { type: "jump", to: 0.9 }]);
});

it("чужие сочетания не трогает", () => {
  expect(press("KeyF", { ctrlKey: true })).toBeNull();
  expect(press("ArrowLeft", { altKey: true })).toBeNull();
  expect(press("KeyC", { metaKey: true })).toBeNull();
  expect([press("Digit1", { shiftKey: true }), press("Tab"), press("NumpadEnter"), press("F5")]).toEqual([null, null, null, null]);
});
