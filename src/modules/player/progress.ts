import { formatTime } from "./format-time";

/** Меньше этого не считаем началом просмотра. */
const MIN_POSITION = 10;
const WATCHED = 0.9;

export type Mark = { position: number; duration: number; watched: boolean; at: number };
/** Прогресс в этом браузере: номер фильма у нас, внутри «film» или серия «s1e5». */
export type Progress = Record<string, Record<string, Mark>>;

const FILM = "film";

function isMark(value: unknown): value is Mark {
  const mark = value as Mark | null;
  return (
    typeof mark === "object" && mark !== null && typeof mark.watched === "boolean" &&
    [mark.position, mark.duration, mark.at].every((n) => typeof n === "number" && Number.isFinite(n))
  );
}

const goodMarks = (marks: unknown): Record<string, Mark> =>
  Object.fromEntries(Object.entries(marks ?? {}).filter((entry): entry is [string, Mark] => isMark(entry[1])));

/** Запись мог испортить кто угодно, поэтому берём только то, что похоже на правду. */
export function readProgress(raw: string | null): Progress {
  let data: unknown;
  try {
    data = JSON.parse(raw ?? "");
  } catch {
    return {};
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) return {};
  const titles = Object.entries(data).map(([id, marks]) => [id, goodMarks(marks)] as const);
  return Object.fromEntries(titles.filter(([, marks]) => Object.keys(marks).length > 0));
}

export const markOf = (progress: Progress, titleId: number, episode: string | null): Mark | undefined => progress[titleId]?.[episode ?? FILM];

export function withMark(progress: Progress, titleId: number, episode: string | null, position: number, duration: number, at: number): Progress {
  if (!(position >= 0 && duration > 0 && Number.isFinite(duration))) return progress;
  const mark: Mark = { position, duration, at, watched: position / duration >= WATCHED };
  return { ...progress, [titleId]: { ...progress[titleId], [episode ?? FILM]: mark } };
}

const isStarted = (mark: Mark | undefined): mark is Mark => mark !== undefined && !mark.watched && mark.position >= MIN_POSITION;

export const resumeAt = (mark: Mark | undefined): number => (isStarted(mark) ? mark.position : 0);

export function percent(mark: Mark | undefined): number {
  if (mark?.watched) return 100;
  return isStarted(mark) ? Math.round((mark.position / mark.duration) * 100) : 0;
}

/** Что написать на главной кнопке и какую серию открыть. episodes: серии с видео по порядку, у фильма пусто. */
export function nextStep(marks: Record<string, Mark> | undefined, episodes: string[]): { label: string; episode: string | null } {
  if (episodes.length === 0) {
    const mark = marks?.[FILM];
    if (mark?.watched) return { label: "Смотреть снова", episode: null };
    return { label: isStarted(mark) ? `Продолжить с ${formatTime(mark.position)}` : "Смотреть", episode: null };
  }

  const last = Object.entries(marks ?? {})
    .filter(([code, mark]) => episodes.includes(code) && (mark.watched || isStarted(mark)))
    .toSorted(([, a], [, b]) => b.at - a.at)[0];
  if (!last) return { label: "Смотреть", episode: episodes[0] };
  const [code, mark] = last;
  const episode = mark.watched ? episodes[episodes.indexOf(code) + 1] : code;
  if (!episode) return { label: "Смотреть снова", episode: episodes[0] };
  const [, season, number] = /^s(\d+)e(\d+)$/.exec(episode) ?? [];
  return { label: `Продолжить: ${season} сезон, ${number} серия`, episode };
}
