import { describe, expect, it, vi } from "vitest";
import { rawListed, rawMovie, rawSeason, rawShow } from "../../../tests/support/tmdb";
import { createTmdbSource } from "./tmdb-client";

const TOKEN = "eyJ-secret-token";
const list = (results: unknown[], total_pages = 9) => Response.json({ page: 1, results, total_pages });
const fail = (status: number, headers = {}) => new Response("{}", { status, headers });

function setup(...answers: (Response | Error)[]) {
  let time = 0;
  const pauses: number[] = [];
  const request = vi.fn<typeof fetch>(async () => {
    const answer = answers.shift();
    if (!answer) throw new Error("лишний запрос");
    if (answer instanceof Error) throw answer;
    return answer;
  });
  const source = createTmdbSource({
    token: TOKEN, fetch: request, now: () => time,
    sleep: async (ms) => { pauses.push(ms); time += ms; },
  });
  const url = (call: number) => new URL(String(request.mock.calls[call][0]));
  return { source, request, pauses, url };
}

describe("клиент TMDB", () => {
  it("просит популярное по-русски, ключ только в заголовке", async () => {
    const { source, request, url } = setup(list([rawListed(7)]));
    expect(await source.listPopular("movie", 3)).toEqual({ ids: [7], received: 1, lastPage: false });
    expect(url(0).pathname).toBe("/3/discover/movie");
    expect(Object.fromEntries(url(0).searchParams)).toMatchObject({ language: "ru-RU", page: "3", include_adult: "false", "vote_count.gte": "100" });
    expect(url(0).href).not.toContain(TOKEN);
    expect(new Headers(request.mock.calls[0][1]?.headers).get("authorization")).toBe(`Bearer ${TOKEN}`);
  });

  it("в списке оставляет русское и не взрослое", async () => {
    const { source } = setup(list([
      rawListed(1), rawListed(2, { title: "Sintel" }), rawListed(3, { title: "Only", overview: "English" }),
      rawListed(4, { adult: true }), rawListed(5, { softcore: true }),
    ], 1));
    expect(await source.listPopular("movie", 1)).toEqual({ ids: [1, 2], received: 5, lastPage: true });
  });

  it("сезоны сериала берёт пачками до 20, без спецвыпусков", async () => {
    const seasons = Array.from({ length: 26 }, (_, i) => ({ season_number: i }));
    const answer = (from: number, to: number) => Response.json(Object.fromEntries(
      Array.from({ length: to - from + 1 }, (_, i) => [`season/${from + i}`, rawSeason(from + i, 1)])));
    const { source, url } = setup(Response.json(rawShow({ seasons })), answer(1, 20), answer(21, 25));
    const show = await source.getTitle("tv", 1);
    expect(show?.seasons).toHaveLength(25);
    expect(url(1).searchParams.get("append_to_response")?.split(",")).toHaveLength(20);
  });

  it("не чаще 10 запросов в секунду, даже одновременно", async () => {
    const { source, pauses } = setup(...Array.from({ length: 3 }, () => Response.json(rawMovie())));
    await Promise.all([1, 2, 3].map((id) => source.getTitle("movie", id)));
    expect(pauses.reduce((sum, ms) => sum + ms, 0)).toBe(200);
  });

  it("повторяет после обрыва и 500, при 429 ждёт сколько просят", async () => {
    const { source, request, pauses } = setup(new TypeError("fetch failed"), fail(500), fail(429, { "retry-after": "20" }), Response.json(rawMovie()));
    expect(await source.getTitle("movie", 1)).toMatchObject({ name: "Тихий берег" });
    expect(request).toHaveBeenCalledTimes(4);
    expect(pauses).toContain(20_000);
  });

  it("при 429 ждут все запросы, а не только получивший отказ", async () => {
    vi.useFakeTimers({ now: 0 });
    try {
      const sentAt: number[] = [];
      const source = createTmdbSource({
        token: TOKEN,
        sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
        fetch: async () => {
          sentAt.push(Date.now());
          return sentAt.length === 1 ? fail(429, { "retry-after": "20" }) : Response.json(rawMovie());
        },
      });
      const all = Promise.all([1, 2, 3].map((id) => source.getTitle("movie", id)));
      await vi.advanceTimersByTimeAsync(30_000);
      await all;
      expect(sentAt).toHaveLength(4);
      expect(sentAt.slice(1).every((time) => time >= 20_000)).toBe(true);
      expect(new Set(sentAt).size).toBe(4);
    } finally {
      vi.useRealTimers();
    }
  });

  it("сдаётся после пяти попыток", async () => {
    const { source, request } = setup(...Array.from({ length: 6 }, () => fail(503)));
    await expect(source.getTitle("movie", 1)).rejects.toThrow(/503/);
    expect(request).toHaveBeenCalledTimes(5);
  });

  it("удалённый фильм это null, неверный ключ это понятная ошибка без самого ключа", async () => {
    expect(await setup(fail(404)).source.getTitle("movie", 1)).toBeNull();
    const denied = setup(fail(401));
    const error = await denied.source.getTitle("movie", 1).catch((e: Error) => e);
    expect(String(error)).toMatch(/TMDB_ACCESS_TOKEN/);
    expect(String(error)).not.toContain(TOKEN);
    expect(denied.request).toHaveBeenCalledTimes(1);
  });

  it("о смене формата сообщает отдельной ошибкой", async () => {
    await expect(setup(Response.json({ id: "нет" })).source.getTitle("movie", 1)).rejects.toThrow(/формат/);
  });
});
