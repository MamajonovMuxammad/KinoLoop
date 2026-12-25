import { videoHosts } from "./modules/video/hosts";
import { IMAGE_HOST } from "./ui/image-host";

/** Что браузеру разрешено загружать. Видео с чужого домена не откроется, даже если попадёт в базу. */
export function contentPolicy(dev: boolean): string {
  const video = videoHosts.map((host) => `https://${host}`).join(" ");
  return [
    "default-src 'self'",
    // Встроенные скрипты добавляет сам Next.js. www.youtube.com нужен для управления плеером YouTube.
    `script-src 'self' 'unsafe-inline' https://www.youtube.com${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: ${IMAGE_HOST}`,
    // data: нужен hls.js для дорожки субтитров.
    `media-src 'self' blob: data: ${video}`,
    // Потоки hls.js читает обычными запросами.
    `connect-src 'self' ${video}`,
    "worker-src 'self' blob:",
    "frame-src https://www.youtube-nocookie.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}
