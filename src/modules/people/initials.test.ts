import { expect, it } from "vitest";
import { initials } from "./initials";

it.each([["Анна Первая", "АП"], ["Мадонна", "М"], ["Роберт Дауни мл.", "РД"], ["  ёла  ", "Ё"], ["", ""], ["𝒜лекс", "𝒜"]])("%s", (name, expected) => {
  expect(initials(name)).toBe(expected);
});
