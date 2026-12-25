import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { join } from "node:path";

const types: Record<string, string> = { mp4: "video/mp4", m4s: "video/iso.segment", m3u8: "application/vnd.apple.mpegurl", vtt: "text/vtt" };

/** Ответ на запрос видео: наши маленькие ролики из tests/fixtures, целиком или кусок. */
export function answerMedia(path: string, range: string | undefined) {
  // clip-720.mp4 и clip-480.mp4 это один и тот же файл: важно, какой адрес попросили.
  const file = path.replace(/^\/test\//, "").replace(/^clip-\d+/, "clip");
  const body = readFileSync(join("tests/fixtures", file));
  const headers: Record<string, string> = {
    "access-control-allow-origin": "*", "accept-ranges": "bytes", "content-type": types[file.split(".").at(-1)!],
  };
  const match = /^bytes=(\d+)-(\d*)$/.exec(range ?? "");
  if (!match) return { status: 200, headers, body };
  const start = Number(match[1]);
  const end = Math.min(match[2] ? Number(match[2]) : Infinity, body.length - 1);
  return { status: 206, headers: { ...headers, "content-range": `bytes ${start}-${end}/${body.length}` }, body: body.subarray(start, end + 1) };
}

export type MediaServer = { origin: string; broken: boolean; server: Server };

/** WebKit не принимает видео, подставленное Playwright, поэтому ему нужен настоящий сервер. */
export async function startMediaServer(): Promise<MediaServer> {
  const media: MediaServer = { origin: "", broken: false, server: createServer() };
  media.server.on("request", (request, response) => {
    if (media.broken) return void response.writeHead(404).end();
    const { status, headers, body } = answerMedia(request.url!, request.headers.range);
    response.writeHead(status, { ...headers, "content-length": body.length }).end(body);
  });
  await new Promise<void>((resolve) => media.server.listen(0, "localhost", resolve));
  media.origin = `http://localhost:${(media.server.address() as AddressInfo).port}`;
  return media;
}
