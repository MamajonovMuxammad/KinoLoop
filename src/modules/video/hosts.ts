import type { VideoKind } from "../../db/enums";

/** Откуда разрешено показывать файлы и потоки. Тот же список уходит в Content-Security-Policy. */
export const videoHosts = [
  // Студия Blender: свои фильмы со свободной лицензией.
  "video.blender.org",
  // Викисклад: фильмы в общественном достоянии.
  "upload.wikimedia.org",
  // Тестовые потоки.
  "test-streams.mux.dev",
  "demo.unified-streaming.com",
  "media.w3.org",
];

/** Номер ролика из ссылки вида youtube.com/watch?v=… */
export function youtubeId(url: string): string | null {
  return /^https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})$/.exec(url)?.[1] ?? null;
}

export function isAllowedVideo(kind: VideoKind, url: string): boolean {
  if (kind === "youtube") return youtubeId(url) !== null;
  const address = URL.parse(url);
  return address?.protocol === "https:" && videoHosts.includes(address.host);
}
