import { expect, test as base, type Page } from "@playwright/test";

const picture = '<svg xmlns="http://www.w3.org/2000/svg" width="500" height="750"><rect width="500" height="750" fill="gray"/></svg>';

/** Страница без выхода в сеть: картинки и YouTube подставные. Любая ошибка в консоли роняет тест. */
export const test = base.extend<{ errors: string[] }>({
  errors: [
    async ({ page }, run) => {
      const errors: string[] = [];
      await page.route("https://image.tmdb.org/**", (route) => route.fulfill({ contentType: "image/svg+xml", body: picture }));
      await page.route("https://www.youtube-nocookie.com/**", (route) => route.fulfill({ contentType: "text/html", body: "<p>Ролик</p>" }));
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
      await run(errors);
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect, type Page };
