"use client";

import { IMAGE_HOST } from "./image-host";

/** Адрес постера или кадра нужной ширины. Допустимые ширины заданы в next.config.ts. */
export default function imageLoader({ src, width }: { src: string; width: number }): string {
  return `${IMAGE_HOST}/t/p/w${width}${src}`;
}
