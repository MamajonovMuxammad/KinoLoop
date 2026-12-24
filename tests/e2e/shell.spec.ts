import { expect, test, type Page } from "@playwright/test";

const sections = [
  { link: "Каталог", path: "/catalog" },
  { link: "Избранное", path: "/favorites" },
  { link: "История", path: "/history" },
  { link: "Главная", path: "/" },
];

const visibleNav = (page: Page) =>
  page.getByRole("navigation", { name: "Разделы" }).filter({ visible: true });

let errors: string[];

test.beforeEach(({ page }) => {
  errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
});

test("разделы открываются и подсвечиваются", async ({ page }) => {
  await page.goto("/");
  for (const { link, path } of sections) {
    await visibleNav(page).getByRole("link", { name: link }).click();
    await expect(page).toHaveURL(path);
    await expect(visibleNav(page).getByRole("link", { name: link })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test("видна ровно одна навигация, страницы не шире экрана", async ({ page }) => {
  for (const path of ["/", "/catalog", "/favorites", "/history", "/login", "/net-takoy"]) {
    await page.goto(path);
    await expect(visibleNav(page)).toHaveCount(1);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, path).toBe(0);
  }
});

test("зоны нажатия не меньше 44 на 44", async ({ page }) => {
  await page.goto("/favorites");
  const targets = page.locator("a:visible, button:visible").filter({ hasNotText: "Перейти к содержимому" });
  for (const target of await targets.all()) {
    const box = await target.boundingBox();
    const name = await target.evaluate((el) => el.getAttribute("aria-label") ?? el.textContent);
    expect(box?.width, `ширина: ${name}`).toBeGreaterThanOrEqual(44);
    expect(box?.height, `высота: ${name}`).toBeGreaterThanOrEqual(44);
  }
});

test("неизвестный адрес отдаёт 404 с выходом в каталог", async ({ page }) => {
  const response = await page.goto("/net-takoy");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Такой страницы нет" })).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: "Открыть каталог" }).click();
  await expect(page).toHaveURL("/catalog");
});

test("с клавиатуры первой доступна ссылка к содержимому", async ({ page, isMobile }) => {
  test.skip(isMobile, "На телефоне нет Tab");
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Перейти к содержимому" });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
});

test("проверка состояния видит базу", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ status: "ok" });
});

test("название сайта в заголовке вкладки и в шапке", async ({ page }) => {
  await page.goto("/catalog");
  await expect(page).toHaveTitle("Каталог | KinoLoop");
  await expect(page.getByRole("link", { name: "KinoLoop, на главную" })).toBeVisible();
});

test("на экране 320 px ничего не вылезает за край", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ["/", "/catalog", "/favorites", "/history", "/login", "/net-takoy"]) {
    await page.goto(path);
    const outside = await page.evaluate(() =>
      [...document.querySelectorAll("header *, main *, nav *")]
        .filter((el) => el.getBoundingClientRect().right > innerWidth + 0.5 || el.getBoundingClientRect().left < -0.5)
        .map((el) => el.outerHTML.slice(0, 80)),
    );
    expect(outside, path).toEqual([]);
  }
});

test("при «уменьшить движение» переходы мгновенные", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const duration = await page
    .getByRole("main")
    .getByRole("link", { name: "Открыть каталог" })
    .evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration));
  expect(duration).toBeLessThan(0.001);
});

test.describe("без скриптов", () => {
  test.use({ javaScriptEnabled: false });

  test("меню работает обычными ссылками", async ({ page }) => {
    await page.goto("/");
    await visibleNav(page).getByRole("link", { name: "Каталог" }).click();
    await expect(page).toHaveURL("/catalog");
    await expect(page.getByRole("heading", { level: 1, name: "Каталог" })).toBeVisible();
  });
});
