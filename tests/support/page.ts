import { expect, test as base, type Page } from "@playwright/test";
import { answerMedia, startMediaServer, type MediaServer } from "./media";

const picture = '<svg xmlns="http://www.w3.org/2000/svg" width="500" height="750"><rect width="500" height="750" fill="gray"/></svg>';

type Fixtures = {
  errors: string[];
  /** broken: видео перестаёт загружаться. */
  media: MediaServer;
};

/** Страница без выхода в сеть: картинки, видео и YouTube подставные. Любая ошибка в консоли роняет тест. */
export const test = base.extend<Fixtures, { mediaServer: MediaServer }>({
  mediaServer: [
    async ({}, run) => {
      const media = await startMediaServer();
      await run(media);
      media.server.close();
    },
    { scope: "worker" },
  ],
  media: [
    async ({ page, browserName, mediaServer }, run) => {
      mediaServer.broken = false;
      await page.route("https://video.blender.org/test/**", (route) => {
        if (mediaServer.broken) return route.fulfill({ status: 404, headers: { "access-control-allow-origin": "*" } });
        return route.fulfill(answerMedia(new URL(route.request().url()).pathname, route.request().headers().range));
      });
      if (browserName === "webkit") {
        await page.addInitScript((origin) => {
          const { set, get } = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, "src")!;
          Object.defineProperty(HTMLMediaElement.prototype, "src", {
            get,
            set(value: string) {
              set!.call(this, value.replace("https://video.blender.org", origin));
            },
          });
        }, mediaServer.origin);
      }
      await run(mediaServer);
    },
    { auto: true },
  ],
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
