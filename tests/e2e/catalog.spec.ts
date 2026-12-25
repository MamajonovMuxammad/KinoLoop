import { expect, test, type Page } from "@playwright/test";

const cards = (page: Page) => page.getByRole("article");
const search = (page: Page) => page.getByRole("searchbox", { name: "Поиск фильмов и сериалов" });
const openFilters = (page: Page) => page.getByRole("button", { name: /^Фильтры/ }).click();
const chips = (page: Page) => page.getByRole("list", { name: "Выбранные фильтры" }).getByRole("listitem");

const picture = '<svg xmlns="http://www.w3.org/2000/svg" width="500" height="750"><rect width="500" height="750" fill="gray"/></svg>';

let errors: string[];
test.beforeEach(async ({ page }) => {
  await page.route("https://image.tmdb.org/**", (route) => route.fulfill({ contentType: "image/svg+xml", body: picture }));
  errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
});
test.afterEach(() => expect(errors).toEqual([]));

test("поиск прощает опечатку и попадает в адрес", async ({ page }) => {
  await page.goto("/catalog");
  await search(page).pressSequentially("солярес", { delay: 40 });
  await expect(page).toHaveURL((url) => url.searchParams.get("q") === "солярес");
  await expect(cards(page).first()).toContainText("Солярис");
  await expect(search(page)).toHaveValue("солярес");
  await page.reload();
  await expect(cards(page).first()).toContainText("Солярис");
  await expect(search(page)).toHaveValue("солярес");
});

test("набранное до загрузки скриптов не стирается", async ({ page }) => {
  await page.route(/\.js(\?|$)/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  await page.goto("/catalog", { waitUntil: "commit" });
  await search(page).pressSequentially("метрополис");
  await expect(cards(page)).toHaveCount(1, { timeout: 10_000 });
  await expect(search(page)).toHaveValue("метрополис");
});

test("буквы не теряются, если печатать с паузами", async ({ page }) => {
  await page.goto("/catalog");
  await search(page).pressSequentially("breaking bad", { delay: 330 });
  await expect(cards(page)).toHaveCount(1);
  await expect(search(page)).toHaveValue("breaking bad");
});

test("переключатель показывает всё, фильмы или сериалы", async ({ page }) => {
  await page.goto("/catalog");
  const group = page.getByRole("group", { name: "Что показать" });
  await group.getByRole("button", { name: "Сериалы" }).click();
  await expect(page).toHaveURL("/catalog?kind=tv");
  await expect(page.getByRole("status")).toHaveText("Найдено: 6");
  await expect(group.getByRole("button", { name: "Сериалы" })).toHaveAttribute("aria-pressed", "true");
  await group.getByRole("button", { name: "Фильмы" }).click();
  await expect(page.getByRole("status")).toHaveText("Найдено: 54");
  await page.goBack();
  await expect(page.getByRole("status")).toHaveText("Найдено: 6");
});

test("быстрый выбор нескольких фильтров не теряет ни одного", async ({ page }) => {
  await page.goto("/catalog");
  await openFilters(page);
  const dialog = page.getByRole("dialog", { name: "Фильтры" });
  // Все нажатия в одном такте: быстрее, чем успевает ответить сервер.
  await dialog.getByRole("group", { name: "Жанр" }).evaluate((group) => {
    const buttons = [...group.querySelectorAll("button")];
    for (const name of ["Драма", "Фантастика"]) buttons.find((button) => button.textContent === name)!.click();
  });
  await dialog.getByRole("button", { name: "До 12+" }).click();
  await dialog.getByLabel("Страна").selectOption({ label: "СССР" });
  await dialog.getByLabel("Год").selectOption("1979");
  await dialog.getByRole("button", { name: "Показать" }).click();
  await expect(dialog).toBeHidden();
  await expect(cards(page)).toHaveCount(1);
  await expect(cards(page)).toContainText("Сталкер");
  await expect(chips(page)).toHaveCount(5);
  await expect(page).toHaveURL("/catalog?genre=drama%2Cfantastika&country=SU&year=1979&age=12");

  const shared = page.url();
  await page.getByRole("button", { name: "Убрать фильтр: 1979" }).click();
  await expect(cards(page)).toHaveCount(2);
  await page.goBack();
  await expect(page).toHaveURL(shared);
  await expect(cards(page)).toHaveCount(1);
});

test("фильтр сразу после ввода не теряет ни запрос, ни фильтр", async ({ page }) => {
  await page.goto("/catalog");
  await openFilters(page);
  const dialog = page.getByRole("dialog", { name: "Фильтры" });
  // Ввод и нажатие в одном такте: быстрее задержки поиска.
  await page.evaluate(() => {
    const input = document.querySelector<HTMLInputElement>("input[type=search]")!;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "игра");
    input.dispatchEvent(new Event("input", { bubbles: true }));
    [...document.querySelectorAll<HTMLButtonElement>("dialog button")].find((button) => button.textContent === "Триллер")!.click();
  });
  await expect(page).toHaveURL(/q=.*genre=triller/);
  await dialog.getByRole("button", { name: "Показать" }).click();
  await expect(cards(page)).toHaveCount(1);
  await expect(cards(page)).toContainText("Игра в кальмара");
});

test("«есть видео» оставляет только то, что можно посмотреть", async ({ page }) => {
  await page.goto("/catalog?video=1");
  await expect(cards(page)).toHaveCount(4);
  await expect(cards(page).filter({ hasText: "Синтел" })).toHaveCount(1);
  await expect(chips(page)).toHaveText("Есть видео");
});

test("«Показать ещё» дополняет сетку, а не заменяет", async ({ page }) => {
  await page.goto("/catalog");
  await expect(page.getByRole("status")).toHaveText("Найдено: 60");
  await expect(cards(page)).toHaveCount(24);
  const first = await cards(page).first().innerText();
  await page.getByRole("link", { name: "Показать ещё" }).click();
  await expect(cards(page)).toHaveCount(48);
  await expect(page).toHaveURL("/catalog?page=2");
  await page.getByRole("link", { name: "Показать ещё" }).click();
  await expect(cards(page)).toHaveCount(60);
  await expect(page.getByRole("link", { name: "Показать ещё" })).toHaveCount(0);
  expect(await cards(page).first().innerText()).toBe(first);
});

test("постер берётся с сервера картинок", async ({ page }) => {
  await page.goto("/catalog?q=проба 1");
  const image = cards(page).first().locator("img");
  await expect(image).toHaveAttribute("src", /^https:\/\/image\.tmdb\.org\/t\/p\/w\d+\/poster\.png$/);
  await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  await expect(image).toBeVisible();
});

test("вместо незагрузившегося постера остаётся каркас", async ({ page }) => {
  await page.route("https://image.tmdb.org/**", (route) => route.abort());
  const refused = page.waitForEvent("requestfailed");
  await page.goto("/catalog?q=проба 1");
  await refused;
  await expect(cards(page).first()).toContainText("Проба 1");
  await expect(cards(page).first().locator("img")).toHaveCount(0);
  // Браузер сам пишет в консоль о незагруженной картинке.
  errors = errors.filter((text) => !text.includes("Failed to load resource") && !text.includes("Blocked by"));
});

test("пустой результат подсказывает выход", async ({ page }) => {
  await page.goto("/catalog?kind=tv&year=1927&q=метрополис");
  await expect(page.getByRole("heading", { name: "По этим фильтрам ничего нет" })).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: "Сериалы" }).click();
  await expect(cards(page)).toHaveCount(1);

  await page.goto("/catalog?q=квадрокоптер");
  await expect(page.getByRole("heading", { name: "По запросу «квадрокоптер» ничего нет" })).toBeVisible();
  await page.getByRole("link", { name: "Очистить поиск" }).click();
  await expect(cards(page)).toHaveCount(24);
  await expect(search(page)).toHaveValue("");
});

test("испорченный адрес открывает каталог", async ({ page }) => {
  await page.goto("/catalog?genre=%D0%B0&year=-5&kind=%27&sort=drop&page=99999&rating=100&age=abc&country=1&video=2");
  await expect(cards(page)).toHaveCount(24);
  await expect(page.getByRole("status")).toHaveText("Найдено: 60");
});

test("лупа в шапке ставит курсор в поиск", async ({ page }) => {
  for (const from of ["/", "/catalog"]) {
    await page.goto(from);
    await page.getByRole("link", { name: "Поиск" }).click();
    await expect(search(page)).toBeFocused();
  }
});

test("лупа работает и после возврата из каталога на другую страницу", async ({ page }) => {
  await page.goto("/catalog?q=метрополис");
  await expect(cards(page)).toHaveCount(1);
  await page.getByRole("link", { name: "KinoLoop, на главную" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Каталог" })).toBeHidden();
  await page.getByRole("link", { name: "Поиск" }).click();
  await expect(page).toHaveURL("/catalog#search");
  await expect(search(page)).toBeFocused();
  await expect(search(page)).toHaveValue("");
  await expect(cards(page)).toHaveCount(24);
});

test("панель закрывается по Escape и возвращает фокус", async ({ page, isMobile }) => {
  test.skip(isMobile, "На телефоне нет Escape");
  await page.goto("/catalog");
  await openFilters(page);
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByRole("button", { name: /^Фильтры/ })).toBeFocused();
});

test("управление не разъезжается, кнопки панели видны без прокрутки", async ({ page, isMobile }) => {
  for (const width of isMobile ? [390, 320] : [1440, 768]) {
    await page.setViewportSize({ width, height: 700 });
    await page.goto("/catalog?kind=tv&year=2019&genre=drama");
    const filters = page.getByRole("button", { name: /^Фильтры/ });
    const [a, b] = [await filters.boundingBox(), await page.getByLabel("Сортировка").boundingBox()];
    expect(a?.y, `${width}`).toBe(b?.y);
    const clipped = await page.getByLabel("Сортировка").evaluate((select: HTMLSelectElement) => {
      const style = getComputedStyle(select);
      const canvas = document.createElement("canvas").getContext("2d")!;
      canvas.font = style.font;
      const room = select.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      return canvas.measureText(select.selectedOptions[0].text).width - room;
    });
    expect(clipped, `подпись сортировки помещается, ${width}`).toBeLessThanOrEqual(0);
    const labels = page.getByRole("group", { name: "Что показать" }).getByRole("button");
    for (const button of await labels.all()) {
      expect(await button.evaluate((el) => el.scrollWidth - el.clientWidth), `${width}`).toBeLessThanOrEqual(0);
      expect((await button.boundingBox())?.height, `${width}`).toBeLessThan(50);
    }
    await filters.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("button", { name: "Показать" })).toBeInViewport({ ratio: 1 });
    await expect(dialog.getByRole("button", { name: "Сбросить фильтры" })).toBeInViewport({ ratio: 1 });
  }
});
