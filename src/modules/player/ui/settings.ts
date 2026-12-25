const KEY = "kinoloop:player";

/** Что плеер помнит между фильмами. */
export type Settings = {
  volume: number;
  muted: boolean;
  /** Высота кадра. null: выбирает плеер. */
  height: number | null;
  /** Название дорожки. null: субтитры выключены. */
  subtitles: string | null;
  voice: string | null;
};

const defaults: Settings = { volume: 1, muted: false, height: null, subtitles: null, voice: null };

export function loadSettings(): Settings {
  let saved: Partial<Settings>;
  try {
    saved = JSON.parse(localStorage.getItem(KEY) ?? "") ?? {};
  } catch {
    return defaults;
  }
  const text = (value: unknown) => (typeof value === "string" ? value : null);
  return {
    volume: typeof saved.volume === "number" && saved.volume >= 0 && saved.volume <= 1 ? saved.volume : 1,
    muted: saved.muted === true,
    height: typeof saved.height === "number" && saved.height > 0 ? saved.height : null,
    subtitles: text(saved.subtitles),
    voice: text(saved.voice),
  };
}

export function saveSettings(change: Partial<Settings>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...loadSettings(), ...change }));
  } catch {
    // Хранилище закрыто, настройки проживут до закрытия страницы.
  }
}
