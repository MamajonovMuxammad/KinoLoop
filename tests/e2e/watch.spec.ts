import { expect, test, type Page } from "../support/page";

const film = "/watch/sintel-2010";
const show = "/watch/vo-vse-tyazhkie-2008";

/** Прошлые страницы остаются в документе скрытыми, поэтому берём видимое. */
const video = (page: Page) => page.locator("video").filter({ visible: true });
const state = (page: Page) =>
  video(page).evaluate((v: HTMLVideoElement) => ({ time: v.currentTime, paused: v.paused, volume: v.volume, muted: v.muted, rate: v.playbackRate, src: v.currentSrc }));
const time = async (page: Page) => (await state(page)).time;
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: true }).filter({ visible: true });
const controls = (page: Page) => page.locator("[class*='group/ui']").filter({ visible: true });
const marks = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("kinoloop:progress") ?? "{}"));
const mark = async (page: Page) => Object.values(Object.values(await marks(page))[0] ?? {})[0] as { position: number; watched: boolean } | undefined;

/** Открывает плеер так же, как человек: нажатием на странице фильма. Иначе браузер не даст включить звук. */
async function open(page: Page, address: string) {
  await page.goto(address.replace("/watch/", "/title/").replace(/\/s\d+e\d+$/, ""));
  await page.getByRole("link", { name: /^(Смотреть|Продолжить)/ }).click();
  await expect.poll(() => time(page)).toBeGreaterThan(0);
  expect((await state(page)).paused).toBe(false);
}

test("фильм играет, место сохраняется, после перезагрузки продолжается", async ({ page }) => {
  await open(page, film);
  await page.keyboard.press("5");
  await expect.poll(() => time(page)).toBeGreaterThanOrEqual(30);
  await page.keyboard.press("k");
  await expect(button(page, "Смотреть")).toBeVisible();
  const stopped = await time(page);
  expect((await mark(page))!.position).toBeCloseTo(stopped, 1);

  await page.reload();
  await expect.poll(() => time(page)).toBeGreaterThanOrEqual(stopped - 0.1);
  await page.getByRole("link", { name: "Назад к описанию" }).click();
  await expect(page.getByRole("link", { name: /^Продолжить с 0:3\d$/ })).toBeVisible();
});

test("перезагрузка в первые мгновения не стирает место", async ({ page }) => {
  await open(page, film);
  await page.keyboard.press("6");
  await page.keyboard.press("k");
  await expect.poll(async () => (await mark(page))?.position).toBeGreaterThanOrEqual(36);
  for (let i = 0; i < 3; i++) await page.reload({ waitUntil: "domcontentloaded" });
  await expect(video(page)).toBeVisible();
  expect((await mark(page))!.position).toBeGreaterThanOrEqual(36);
});

test("после ухода видео не играет, возврат продолжает с того же места", async ({ page }) => {
  await open(page, film);
  await page.keyboard.press("3");
  await expect.poll(() => time(page)).toBeGreaterThanOrEqual(18);
  await page.getByRole("link", { name: "Назад к описанию" }).click();
  await expect(page.getByRole("link", { name: /^Продолжить с/ })).toBeVisible();
  expect(await page.locator("video").evaluateAll((all) => all.every((v) => (v as HTMLVideoElement).paused))).toBe(true);
  await page.goBack();
  await expect.poll(() => time(page)).toBeGreaterThanOrEqual(18);
});

test("досмотренное начинается сначала", async ({ page }) => {
  await open(page, film);
  await page.keyboard.press("9");
  await expect.poll(async () => { await page.keyboard.press("k"); return (await mark(page))?.watched; }).toBe(true);
  await page.getByRole("link", { name: "Назад к описанию" }).click();
  await page.getByRole("link", { name: "Смотреть снова" }).click();
  await expect.poll(() => time(page)).toBeGreaterThan(0);
  expect(await time(page)).toBeLessThan(10);
});

test("клавиши", async ({ page, isMobile }) => {
  test.skip(isMobile, "на телефоне клавиатуры нет");
  await open(page, film);
  await page.keyboard.press("Space");
  await expect.poll(async () => (await state(page)).paused).toBe(true);
  await page.keyboard.press("5");
  expect(await time(page)).toBeCloseTo(30, 0);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("l");
  expect(await time(page)).toBeCloseTo(50, 0);
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("j");
  await page.keyboard.press("j");
  expect(await time(page)).toBeCloseTo(20, 0);
  await page.keyboard.press("ArrowDown");
  expect((await state(page)).volume).toBeCloseTo(0.9);
  await page.keyboard.press("m");
  expect((await state(page)).muted).toBe(true);
  await page.keyboard.press("Control+Digit1");
  expect(await time(page), "чужое сочетание не трогаем").toBeCloseTo(20, 0);

  await button(page, "Вперёд 10 секунд").focus();
  await page.keyboard.press("Space");
  expect(await time(page), "пробел нажимает кнопку в фокусе").toBeCloseTo(30, 0);
  expect((await state(page)).paused).toBe(true);

  await page.keyboard.press("f");
  await expect(button(page, "Выйти из полного экрана")).toBeVisible();
  await page.keyboard.press("f");
  await expect(button(page, "Во весь экран")).toBeVisible();
  await page.keyboard.down("m");
  await page.keyboard.down("m");
  await page.keyboard.up("m");
  expect((await state(page)).muted, "удержание считается одним нажатием").toBe(false);

  await page.reload();
  await expect.poll(async () => (await state(page)).volume, "громкость запомнилась").toBeCloseTo(0.9);
});

test("управление прячется, но не при открытом меню и не при фокусе на кнопке", async ({ page, isMobile }) => {
  test.skip(isMobile, "для мыши и клавиатуры");
  await open(page, film);
  await expect(controls(page)).toHaveCSS("opacity", "0", { timeout: 8000 });
  await page.mouse.move(400, 300);
  await page.mouse.move(420, 320);
  await expect(controls(page)).toHaveCSS("opacity", "1");

  await button(page, "Качество и скорость").click();
  await page.waitForTimeout(4000);
  await expect(controls(page)).toHaveCSS("opacity", "1");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // Escape вернул фокус на кнопку, это тоже клавиатура.
  await page.waitForTimeout(4000);
  await expect(controls(page)).toHaveCSS("opacity", "1");
  await page.keyboard.press("Tab");
  await page.locator(":focus").evaluate((element: HTMLElement) => element.blur());
  await expect(controls(page)).toHaveCSS("opacity", "0", { timeout: 8000 });
});

test("щелчок ставит паузу, но мимо открытого меню только закрывает его", async ({ page, isMobile }) => {
  test.skip(isMobile, "для мыши");
  await open(page, film);
  await page.mouse.click(400, 300);
  await expect.poll(async () => (await state(page)).paused).toBe(true);
  await button(page, "Качество и скорость").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.mouse.click(400, 300);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect((await state(page)).paused).toBe(true);
  // Щелчок по полосе перематывает.
  const bar = (await page.getByRole("slider", { name: "Место в фильме" }).boundingBox())!;
  await page.mouse.click(bar.x + bar.width / 4, bar.y + bar.height / 2);
  expect(await time(page)).toBeCloseTo(15, 0);
});

test("качество, скорость и субтитры не сбивают место", async ({ page, browserName }) => {
  await open(page, film);
  await page.keyboard.press("4");
  // WebKit для Windows не показывает место у нового видео, пока оно не играет. Настоящий Safari показывает.
  const paused = browserName !== "webkit";
  if (paused) await page.keyboard.press("k");
  await expect.poll(async () => (await state(page)).paused).toBe(paused);
  const before = await state(page);
  const other = before.src.includes("clip-720") ? "480" : "720";

  await button(page, "Качество и скорость").click();
  await page.getByText("1,5×").click();
  // Полоса и время не прыгают к началу, пока грузится другое качество.
  await page.evaluate(() => {
    const bar = document.querySelector("[role=slider][aria-valuetext]")!;
    const seen: number[] = [];
    Object.assign(window, { seen });
    new MutationObserver(() => seen.push(Number(bar.getAttribute("aria-valuenow")))).observe(bar, { attributes: true });
  });
  await page.getByText(`${other}p`, { exact: true }).click();
  await expect.poll(async () => (await state(page)).src).toContain(`clip-${other}`);
  await expect.poll(() => time(page)).toBeGreaterThanOrEqual(before.time - 0.1);
  expect(await time(page)).toBeLessThan(before.time + 10);
  expect(await state(page)).toMatchObject({ paused, rate: 1.5 });
  if (paused) expect((await page.evaluate(() => (window as unknown as { seen: number[] }).seen)).filter((at) => at < 20)).toEqual([]);
  await expect(page.getByRole("dialog").getByRole("link", { name: "Видео: CC BY 3.0, Автор" })).toBeVisible();
  await page.keyboard.press("Escape");

  await button(page, "Субтитры").click();
  await page.getByText("Русские").click();
  await page.keyboard.press("Escape");
  await page.keyboard.press("4");
  await expect(page.getByText("Ты придурок, Том!")).toBeVisible();
  await page.keyboard.press("c");
  await expect(page.getByText("Ты придурок, Том!")).toHaveCount(0);
});

test("поток: качество и озвучка из него самого", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "WebKit для Windows не умеет HLS, на настоящем iPhone умеет");
  await open(page, "/watch/potok-1990");
  await button(page, "Качество и скорость").click();
  await page.getByText("90p", { exact: true }).click();
  await expect(page.getByRole("radio", { name: "90p", exact: true })).toBeChecked();
  await page.keyboard.press("Escape");
  await button(page, "Озвучка").click();
  await expect(page.getByRole("dialog").getByRole("radio", { name: "Дубляж" })).toBeChecked();
  await page.getByText("Оригинал").filter({ visible: true }).click();
  await expect(page.getByRole("dialog").getByRole("radio", { name: "Оригинал" })).toBeChecked();
  await page.keyboard.press("Escape");
  await page.keyboard.press("c");
  await expect(page.getByText("Проверка субтитров")).toBeVisible();
  await page.keyboard.press("5");
  await expect.poll(() => time(page)).toBeGreaterThan(30);
  expect((await state(page)).paused).toBe(false);
  await page.reload();
  await expect.poll(() => time(page)).toBeGreaterThan(29);
});

test("серия: отсчёт, отмена, следующая, конец", async ({ page }) => {
  await open(page, show);
  await expect(page).toHaveURL(`${show}/s1e1`);
  await expect(page.getByText("1 сезон, 1 серия", { exact: true }).filter({ visible: true })).toBeVisible();
  await expect(page.getByText("Тестовое видео").filter({ visible: true })).toBeVisible();
  const toEnd = () => video(page).evaluate((v: HTMLVideoElement) => { v.currentTime = v.duration - 0.5; void v.play(); });

  await toEnd();
  const offer = page.getByRole("region", { name: "Следующая серия" }).filter({ visible: true });
  await expect(offer).toBeVisible();
  await offer.getByRole("button", { name: "Отмена" }).click();
  await expect(offer).toHaveCount(0);
  await expect(page).toHaveURL(`${show}/s1e1`);

  await button(page, "Смотреть").click();
  await toEnd();
  await expect(offer).toBeVisible();
  // Отсчёт сам включает следующую.
  await expect(page).toHaveURL(`${show}/s1e2`, { timeout: 15_000 });
  await expect.poll(() => time(page)).toBeGreaterThan(0);

  await page.getByRole("link", { name: "Следующая серия" }).filter({ visible: true }).click();
  await expect(page).toHaveURL(`${show}/s2e1`);
  await expect.poll(() => time(page)).toBeGreaterThan(0);
  await expect(page.getByRole("link", { name: "Следующая серия" }).filter({ visible: true })).toHaveCount(0);
  await toEnd();
  await expect(button(page, "Смотреть")).toBeVisible();
  await expect(offer).toHaveCount(0);

  // «Назад» ведёт к сериалу, а не по всем сериям подряд.
  await page.goBack();
  await expect(page).toHaveURL(/title/);
  await expect(page.getByRole("link", { name: "Смотреть снова" })).toBeVisible();
});

test("заставку можно пропустить, список серий переключает", async ({ page, isMobile }) => {
  await page.goto(`${show}/s1e2`);
  const skip = button(page, "Пропустить заставку");
  await expect(video(page)).toBeVisible();
  await expect.poll(() => video(page).evaluate((v: HTMLVideoElement) => v.readyState)).toBeGreaterThan(1);
  await expect(skip).toHaveCount(0);
  await video(page).evaluate((v: HTMLVideoElement) => { v.currentTime = 7; });
  await skip.click();
  expect(await time(page)).toBeGreaterThanOrEqual(20);
  await expect(skip).toHaveCount(0);

  if (isMobile) return;
  await button(page, "Список серий").click();
  const list = page.getByRole("dialog", { name: "Список серий" });
  await expect(list.getByRole("link")).toHaveCount(2);
  await list.getByRole("combobox", { name: "Сезон" }).selectOption("2");
  await list.getByRole("link", { name: "Серия 1" }).click();
  await expect(page).toHaveURL(`${show}/s2e1`);
});

test("ошибка: видно место, «Повторить» продолжает с него", async ({ page, media, errors }) => {
  await open(page, film);
  await page.keyboard.press("5");
  await expect.poll(() => time(page)).toBeGreaterThanOrEqual(30);
  await page.keyboard.press("k");
  await expect(button(page, "Смотреть")).toBeVisible();
  media.broken = true;
  await button(page, "Качество и скорость").click();
  const other = (await state(page)).src.includes("clip-720") ? "480p" : "720p";
  await page.getByText(other, { exact: true }).click();
  const alert = page.getByRole("alert").filter({ hasText: "Видео не загрузилось" });
  await expect(alert).toContainText("Продолжим с 0:3");
  media.broken = false;
  await alert.getByRole("button", { name: "Повторить" }).click();
  await expect.poll(() => time(page)).toBeGreaterThanOrEqual(30);
  await expect(alert).toHaveCount(0);
  // Браузер сам пишет в консоль о ненайденном файле.
  errors.length = 0;
});

test("касания: одиночное показывает управление, двойное по краю перематывает", async ({ page, isMobile }) => {
  test.skip(!isMobile, "для телефона");
  await open(page, film);
  await expect(controls(page)).toHaveCSS("opacity", "0", { timeout: 8000 });
  await page.touchscreen.tap(195, 300);
  await expect(controls(page)).toHaveCSS("opacity", "1");
  await page.touchscreen.tap(195, 300);
  await expect(controls(page)).toHaveCSS("opacity", "0");
  const before = await time(page);
  await page.touchscreen.tap(360, 300);
  await page.touchscreen.tap(360, 300);
  await expect.poll(() => time(page)).toBeGreaterThanOrEqual(before + 10);
  expect((await state(page)).paused, "касание не ставит паузу").toBe(false);
});

test.describe("YouTube", () => {
  const fakeApi = (error: boolean) => `
    window.YT = { Player: function (frame, { events }) {
      ${error ? "setTimeout(() => events.onError(), 50);" : ""}
      return { getCurrentTime: () => 125, getDuration: () => 1000 };
    } };
    window.onYouTubeIframeAPIReady();`;

  test("обычный плеер, поверх ничего нет, место сохраняется", async ({ page }) => {
    await page.route("https://www.youtube.com/iframe_api", (route) => route.fulfill({ contentType: "text/javascript", body: fakeApi(false) }));
    await page.goto("/watch/rolik-1990");
    const frame = page.locator("iframe").filter({ visible: true });
    await expect(frame).toHaveAttribute("src", /youtube-nocookie\.com\/embed\/UkkJZweYaLI\?.*start=0/);
    await expect(frame).toHaveAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    const box = (await frame.boundingBox())!;
    // В каждой точке ролика сверху именно он.
    const covered = await page.evaluate(({ x, y, width, height }) => {
      const points = [0.02, 0.25, 0.5, 0.75, 0.98].flatMap((a) => [0.02, 0.5, 0.98].map((b) => [x + width * a, y + height * b]));
      return points.filter(([left, top]) => document.elementFromPoint(left, top)?.tagName !== "IFRAME").length;
    }, box);
    expect(covered).toBe(0);
    await page.waitForFunction(() => "YT" in window);
    await page.getByRole("link", { name: "Назад к описанию" }).click();
    await expect(page.getByRole("link", { name: "Продолжить с 2:05" })).toBeVisible();
    await expect(page.locator("iframe"), "после ухода ролик не играет").toHaveCount(0);
    await page.getByRole("link", { name: "Продолжить с 2:05" }).click();
    await expect(frame).toHaveAttribute("src", /start=125/);
  });

  test("показ запрещён: объясняем и даём ссылку", async ({ page }) => {
    await page.route("https://www.youtube.com/iframe_api", (route) => route.fulfill({ contentType: "text/javascript", body: fakeApi(true) }));
    await page.goto("/watch/rolik-1990");
    await expect(page.getByRole("alert").filter({ hasText: "YouTube не показал это видео" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Открыть на YouTube" })).toHaveAttribute("href", "https://www.youtube.com/watch?v=UkkJZweYaLI");
  });
});

test("страница сериала: прогресс у серий и ссылки только там, где есть видео", async ({ page }) => {
  await open(page, show);
  await page.keyboard.press("5");
  await page.keyboard.press("k");
  await expect(button(page, "Смотреть")).toBeVisible();
  await page.getByRole("link", { name: "Назад к описанию" }).click();
  await expect(page.getByRole("link", { name: "Продолжить: 1 сезон, 1 серия" })).toBeVisible();
  const list = page.getByRole("region", { name: "Сезоны и серии" }).getByRole("listitem");
  await expect(list.first()).toContainText("Просмотрено 50%");
  await expect(list.getByRole("link")).toHaveCount(2);
  await page.goto("/title/vo-vse-tyazhkie-2008?season=2");
  await expect(list.getByRole("link")).toHaveCount(1);
  await expect(page.getByText("Тестовое видео, не сам сериал")).toBeVisible();
});

test("чего нет, то честно не открывается", async ({ page }) => {
  await page.goto("/watch/tikhiy-bereg-1990");
  await expect(page.getByRole("heading", { level: 1, name: "Видео пока нет" })).toBeVisible();
  for (const address of ["/watch/net-takogo", `${show}/s9e9`, `${show}/s1`, `${film}/s1e1`]) {
    await page.goto(address);
    await expect(page.getByRole("heading", { level: 1, name: "Такой страницы нет" }), address).toBeVisible();
  }
});

test("хранилище браузера закрыто: фильм всё равно играет", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, "localStorage", { get: () => { throw new DOMException("Закрыто", "SecurityError"); } }));
  await open(page, film);
  await page.keyboard.press("k");
  await expect(button(page, "Смотреть")).toBeVisible();
});

test("плеер помещается на экран 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto(`${show}/s1e1`);
  await expect(button(page, "Во весь экран")).toBeVisible();
  for (const element of await controls(page).locator("button, a").filter({ visible: true }).all()) {
    const box = (await element.boundingBox())!;
    expect(box.x >= 0 && box.x + box.width <= 320, await element.getAttribute("aria-label") ?? "").toBe(true);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
});
