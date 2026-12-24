import { expect, test, type Page } from "../support/page";

const shore = "/title/tikhiy-bereg-1990";
const h1 = (page: Page, name: string | RegExp) => page.getByRole("heading", { level: 1, name, exact: true });
const section = (page: Page, name: string) => page.getByRole("region", { name });
const episodes = (page: Page) => section(page, "Сезоны и серии").getByRole("listitem");

test("карточка каталога открывает страницу, «Назад» возвращает подборку", async ({ page }) => {
  await page.goto("/catalog?q=тихий берег");
  await page.getByRole("article").first().getByRole("link").click();
  await expect(page).toHaveURL(shore);
  await expect(h1(page, "Тихий берег")).toBeVisible();
  await expect(page).toHaveTitle("Тихий берег (1990) | KinoLoop");
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.goBack();
  await expect(page).toHaveURL(/catalog\?q=/);
  await expect(page.getByRole("article").first()).toContainText("Тихий берег");
});

test("постер перелетает из карточки на страницу", async ({ page }) => {
  await page.goto("/catalog?q=тихий берег");
  await expect(page.getByRole("article").first().locator("img")).toBeVisible();
  // Записываем, какие предметы браузер переносил с места на место.
  await page.evaluate(() => {
    const flown: string[] = [];
    Object.assign(window, { flown });
    const watch = () => {
      for (const animation of document.getAnimations()) {
        const target = (animation.effect as KeyframeEffect | null)?.pseudoElement;
        if (target?.includes("poster-") && !flown.includes(target)) flown.push(target);
      }
      requestAnimationFrame(watch);
    };
    watch();
  });
  await page.getByRole("article").first().getByRole("link").click();
  await expect(h1(page, "Тихий берег")).toBeVisible();
  // Страница бывает готова на миг раньше, чем браузер начнёт движение.
  const flown = () => page.evaluate(() => (window as unknown as { flown: string[] }).flown);
  await expect.poll(flown).toContain("::view-transition-group(poster-tikhiy-bereg-1990)");
  expect((await flown()).filter((name) => !name.includes("tikhiy-bereg-1990"))).toEqual([]);
});

test("на странице есть все разделы и честные подписи", async ({ page }) => {
  await page.goto(shore);
  const main = page.getByRole("main");
  for (const text of ["Quiet Shore", "7,4 на TMDB", "1 ч 41 мин", "PG-13 (США)", "Видео пока нет", "Смотритель маяка находит письмо."]) {
    await expect(main.getByText(text, { exact: true })).toBeVisible();
  }
  await expect(section(page, "Режиссёр и актёры").getByRole("listitem")).toHaveCount(15);
  await expect(section(page, "Режиссёр и актёры").getByRole("listitem").first()).toContainText("Режиссёр, Смотритель");
  await expect(section(page, "Кадры").getByRole("img")).toHaveCount(6);
  await expect(section(page, "Части серии").getByRole("listitem")).toHaveCount(1);
  await expect(section(page, "Похожие фильмы").getByRole("listitem")).toHaveCount(8);
  const data = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(data).toMatchObject({ "@type": "Movie", name: "Тихий берег" });
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", "https://image.tmdb.org/t/p/w1280/back.png");
});

test("разделы без данных скрыты, чужого возраста не выдумываем", async ({ page }) => {
  await page.goto("/title/proba-10-1990");
  await expect(h1(page, "Проба 10")).toBeVisible();
  await expect(page.getByText("Возраст не указан")).toBeVisible();
  await expect(page.getByRole("main").getByRole("heading", { level: 2 })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Трейлер" })).toHaveCount(0);
});

test("переход к другой части показывает её с начала страницы", async ({ page }) => {
  await page.goto(shore);
  await section(page, "Части серии").getByRole("link").click();
  await expect(h1(page, "Тихий берег 2")).toBeVisible();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await section(page, "Части серии").getByRole("link").click();
  await expect(h1(page, "Тихий берег")).toBeVisible();
  await page.goBack();
  await expect(h1(page, "Тихий берег 2")).toBeVisible();
});

test("трейлер открывается по нажатию и выключается при закрытии", async ({ page, isMobile }) => {
  const requests: string[] = [];
  page.on("request", (request) => request.url().includes("youtube") && requests.push(request.url()));
  await page.goto(shore);
  const button = page.getByRole("button", { name: "Трейлер", exact: true });
  await button.click();
  const dialog = page.getByRole("dialog", { name: "Трейлер" });
  await expect(dialog.locator("iframe")).toHaveAttribute("src", /^https:\/\/www\.youtube-nocookie\.com\/embed\/test-trailer/);
  expect(requests).toHaveLength(1);
  await expect(dialog.getByRole("link", { name: "Открыть на YouTube" })).toBeInViewport({ ratio: 1 });
  await dialog.getByRole("button", { name: "Закрыть трейлер" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator("iframe")).toHaveCount(0);
  if (!isMobile) await expect(button).toBeFocused();
});

test("длинный сезон идёт частями, выбор хранится в адресе", async ({ page }) => {
  await page.goto("/catalog?q=игра в кальмара");
  await page.getByRole("article").getByRole("link").click();
  await expect(episodes(page)).toHaveCount(100);
  await page.getByLabel("Серии", { exact: true }).selectOption({ label: "Серии 201–250" });
  await expect(episodes(page)).toHaveCount(50);
  await expect(episodes(page).first()).toContainText("Серия 201");
  await page.getByRole("button", { name: "2 сезон" }).click();
  await expect(episodes(page)).toHaveCount(3);
  await expect(page).toHaveURL(/\?season=2$/);
  await expect(page.getByLabel("Серии", { exact: true })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("button", { name: "2 сезон" })).toHaveAttribute("aria-pressed", "true");
  await expect(episodes(page)).toHaveCount(3);
});

test("много сезонов: список вместо кнопок, неизвестный сезон открывает первый", async ({ page }) => {
  await page.goto("/catalog?q=во все тяжкие");
  await page.getByRole("article").getByRole("link").click();
  await page.getByRole("combobox", { name: "Сезон" }).selectOption("11");
  await expect(page).toHaveURL(/\?season=11$/);
  await expect(episodes(page)).toHaveCount(2);
  await page.goto(page.url().replace("season=11", "season=99&part=-1"));
  await expect(page.getByRole("combobox", { name: "Сезон" })).toHaveValue("1");
  await expect(episodes(page)).toHaveCount(2);
});

test("ряд листается стрелками", async ({ page, isMobile }) => {
  test.skip(isMobile, "На телефоне ряд двигают пальцем");
  await page.goto(shore);
  const next = page.getByRole("button", { name: "Режиссёр и актёры: вперёд" });
  const last = section(page, "Режиссёр и актёры").getByRole("listitem").last();
  await expect(page.getByRole("button", { name: "Режиссёр и актёры: назад" })).toHaveAttribute("aria-disabled", "true");
  await next.click();
  await expect(last).toBeInViewport();
  // Ширины экрана хватает на две прокрутки, затем стрелка гаснет, но фокус не теряет.
  await expect.poll(() => next.locator("xpath=ancestor::section//ul").evaluate((list) => list.scrollLeft)).toBeGreaterThan(500);
  await next.press("Enter");
  await expect(next).toHaveAttribute("aria-disabled", "true");
  await expect(next).toBeFocused();
});

test("актёр открывает свою страницу, оттуда можно вернуться к фильму", async ({ page }) => {
  await page.goto(shore);
  await page.getByRole("link", { name: /Пётр Третий/ }).click();
  await expect(page).toHaveURL("/person/petr-tretiy-1");
  await expect(h1(page, "Пётр Третий")).toBeVisible();
  await expect(page.getByText("ПТ", { exact: true }).filter({ visible: true })).toBeVisible();
  await expect(section(page, "Роли").getByRole("article")).toContainText("Смотритель");
  await section(page, "Режиссёрские работы").getByRole("link").click();
  await expect(h1(page, "Тихий берег")).toBeVisible();
});

test("неизвестный фильм и человек: «Такой страницы нет», одна шапка, вне поиска", async ({ page }) => {
  for (const path of ["/title/net-takogo", "/title/%00", "/title/%27", "/person/net-takogo"]) {
    await page.goto(path);
    await expect(h1(page, "Такой страницы нет"), path).toBeVisible();
    await expect(page.getByRole("banner"), path).toHaveCount(1);
    await expect(page.locator('meta[name="robots"]').first(), path).toHaveAttribute("content", /noindex/);
  }
});

test("«О сайте» открывается из подвала и называет источник данных", async ({ page }) => {
  await page.goto("/catalog?q=метрополис");
  await page.getByRole("contentinfo").getByRole("link", { name: "О сайте" }).click();
  await expect(h1(page, "О сайте")).toBeVisible();
  await expect(page.getByRole("img", { name: "TMDB" })).toBeVisible();
  await expect(page.getByText("This website uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.")).toBeVisible();
});

test("ничего не вылезает за край, зоны нажатия не меньше 44", async ({ page, isMobile }) => {
  await page.goto("/catalog?q=очень длинное название");
  const long = await page.getByRole("article").first().getByRole("link").getAttribute("href");
  for (const width of isMobile ? [390, 320] : [1440, 1024, 768]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of [shore, long!, "/person/petr-tretiy-1", "/about"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const outside = await page.evaluate(() => {
        const wide = [...document.querySelectorAll("header *, main *, footer *")].filter((el) => {
          const { left, right, width } = el.getBoundingClientRect();
          return width > 0 && !el.closest("ul.snap-x") && !el.closest("[class*=title-backdrop]") && (right > innerWidth + 0.5 || left < -0.5);
        });
        return [document.documentElement.scrollWidth - document.documentElement.clientWidth, ...wide.map((el) => el.outerHTML.slice(0, 90))];
      });
      expect(outside, `${path} ${width}`).toEqual([0]);
    }
    await page.goto(shore);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    for (const target of await page.locator("main a:visible, main button:visible, footer a:visible").all()) {
      const box = (await target.boundingBox())!;
      expect(Math.min(box.width, box.height), await target.innerText()).toBeGreaterThanOrEqual(44);
    }
  }
});

test("при «уменьшить движение» постер не летит", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/catalog?q=тихий берег");
  await page.getByRole("article").first().getByRole("link").click();
  await expect(h1(page, "Тихий берег")).toBeVisible();
  const moving = await page.evaluate(() => document.getAnimations().filter((a) => (a.effect as KeyframeEffect).pseudoElement?.includes("poster-")).length);
  expect(moving).toBe(0);
});
