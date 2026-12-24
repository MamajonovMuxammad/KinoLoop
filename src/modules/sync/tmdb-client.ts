import { setTimeout as delay } from "node:timers/promises";
import { z } from "zod";
import type { TitleKind } from "@/db/enums";
import { FormatError, type CatalogSource, type SourcePage } from "./source";
import { isRussian, mapMovie, mapShow, showSchema } from "./tmdb-map";

const API = "https://api.themoviedb.org/3";
/** 10 запросов в секунду. TMDB просит держаться в пределах примерно 40. */
const REQUEST_GAP_MS = 100;
const MAX_ATTEMPTS = 5;
const TIMEOUT_MS = 30_000;
/** Больше 20 вложенных ответов TMDB за один запрос не отдаёт. */
const MAX_APPEND = 20;
/** Дальше 500-й страницы TMDB не листает. */
const MAX_PAGE = 500;

const MIN_VOTES = { movie: { popular: 100, fresh: 10 }, tv: { popular: 30, fresh: 5 } };
/** Новости, реалити и ток-шоу. */
const NOT_SERIES = "10763,10764,10767";
const DATE_FIELD = { movie: "primary_release_date", tv: "first_air_date" };

const extras = "videos,images,recommendations";
const LANGUAGES = { include_image_language: "ru,en,null", include_video_language: "ru,en" };

const listSchema = z.object({
  total_pages: z.int(),
  results: z.array(
    z.object({
      id: z.int(), title: z.string().optional(), name: z.string().optional(), overview: z.string().nullish(),
      adult: z.boolean().default(false), softcore: z.boolean().default(false),
    }),
  ),
});

class TemporaryError extends Error {
  constructor(message: string, readonly retryAfterMs?: number) {
    super(message);
  }
}

type Options = {
  token: string;
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<unknown>;
  now?: () => number;
};

export function createTmdbSource({ token, fetch: request = fetch, sleep = delay, now = Date.now }: Options): CatalogSource {
  let nextRequestAt = -Infinity;
  let pausedUntil = -Infinity;

  /** Ждёт своей очереди. Если за это время сервер попросил паузу, встаёт в очередь заново. */
  async function takeTurn(): Promise<void> {
    do {
      // Место занимаем до ожидания, иначе одновременные запросы уйдут вместе.
      const startAt = Math.max(now(), nextRequestAt, pausedUntil);
      nextRequestAt = startAt + REQUEST_GAP_MS;
      if (startAt > now()) await sleep(startAt - now());
    } while (now() < pausedUntil);
  }

  async function send(path: string, query: Record<string, string>): Promise<unknown> {
    await takeTurn();

    const attempt = async <T>(action: () => Promise<T>): Promise<T> => {
      try {
        return await action();
      } catch (error) {
        throw new TemporaryError(`TMDB не отвечает: ${error instanceof Error ? error.message : "неизвестная ошибка"}`);
      }
    };
    const response = await attempt(() =>
      request(`${API}${path}?${new URLSearchParams({ language: "ru-RU", ...query })}`, {
        headers: { accept: "application/json", authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }),
    );
    if (response.status === 429 || response.status >= 500) {
      const seconds = Number(response.headers.get("retry-after"));
      throw new TemporaryError(`TMDB ответил ${response.status}`, seconds > 0 ? seconds * 1000 : undefined);
    }
    if (response.status === 404) return null;
    if (response.status === 401) throw new Error("TMDB не принял ключ. Проверьте TMDB_ACCESS_TOKEN в файле .env");
    if (!response.ok) throw new Error(`TMDB ответил ${response.status}`);
    return attempt(() => response.json());
  }

  async function get(path: string, query: Record<string, string>): Promise<unknown> {
    for (let attempt = 1; ; attempt++) {
      try {
        return await send(path, query);
      } catch (error) {
        if (!(error instanceof TemporaryError) || attempt === MAX_ATTEMPTS) throw error;
        // Паузу по просьбе сервера соблюдают все запросы, а не только этот.
        if (error.retryAfterMs) pausedUntil = Math.max(pausedUntil, now() + error.retryAfterMs);
        else await sleep(1000 * 2 ** attempt);
      }
    }
  }

  function read<T>(what: string, parse: () => T): T {
    try {
      return parse();
    } catch (error) {
      if (!(error instanceof z.ZodError)) throw error;
      throw new FormatError(`Неожиданный формат ответа TMDB, ${what}: ${z.prettifyError(error)}`);
    }
  }

  async function discover(kind: TitleKind, page: number, query: Record<string, string>): Promise<SourcePage> {
    const body = await get(`/discover/${kind}`, {
      page: String(page), sort_by: "popularity.desc", include_adult: "false",
      ...(kind === "tv" ? { without_genres: NOT_SERIES } : {}), ...query,
    });
    const { results, total_pages } = read(`список ${kind}`, () => listSchema.parse(body));
    return {
      ids: results
        .filter((r) => !r.adult && !r.softcore && (isRussian(r.title ?? r.name) || isRussian(r.overview)))
        .map((r) => r.id),
      received: results.length,
      lastPage: page >= Math.min(total_pages, MAX_PAGE),
    };
  }

  async function getShow(id: number) {
    const show = await get(`/tv/${id}`, { append_to_response: `${extras},aggregate_credits,content_ratings`, ...LANGUAGES });
    if (!show) return null;
    const { seasons } = read(`сериал ${id}`, () => showSchema.pick({ seasons: true }).parse(show));
    // Нулевой сезон у TMDB это спецвыпуски.
    const keys = [...new Set(seasons.map((s) => s.season_number))].filter((n) => n > 0).map((n) => `season/${n}`);
    const loaded: unknown[] = [];
    for (let from = 0; from < keys.length; from += MAX_APPEND) {
      const part = keys.slice(from, from + MAX_APPEND);
      const body = (await get(`/tv/${id}`, { append_to_response: part.join(",") })) as Record<string, unknown> | null;
      loaded.push(...part.flatMap((key) => (body?.[key] ? [body[key]] : [])));
    }
    return read(`сериал ${id}`, () => mapShow(show, loaded));
  }

  async function getMovie(id: number) {
    const movie = await get(`/movie/${id}`, { append_to_response: `${extras},credits,release_dates`, ...LANGUAGES });
    return movie ? read(`фильм ${id}`, () => mapMovie(movie)) : null;
  }

  return {
    listPopular: (kind, page) => discover(kind, page, { "vote_count.gte": String(MIN_VOTES[kind].popular) }),
    listNew: (kind, page, since) =>
      discover(kind, page, { "vote_count.gte": String(MIN_VOTES[kind].fresh), [`${DATE_FIELD[kind]}.gte`]: since }),
    getTitle: (kind, id) => (kind === "movie" ? getMovie(id) : getShow(id)),
  };
}
