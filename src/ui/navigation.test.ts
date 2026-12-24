import { describe, expect, it } from "vitest";
import { isActivePath } from "./navigation";

describe("isActivePath", () => {
  it("главная активна только на точном адресе", () => {
    expect(isActivePath("/", "/")).toBe(true);
    expect(isActivePath("/catalog", "/")).toBe(false);
  });

  it("раздел активен на себе и на вложенных страницах", () => {
    expect(isActivePath("/catalog", "/catalog")).toBe(true);
    expect(isActivePath("/catalog/fantasy", "/catalog")).toBe(true);
  });

  it("похожее начало адреса не считается разделом", () => {
    expect(isActivePath("/catalogue", "/catalog")).toBe(false);
  });
});
