"use client";

import { useMemo, useSyncExternalStore } from "react";
import { markOf, readProgress, withMark, type Progress } from "../progress";

const KEY = "kinoloop:progress";
const CHANGED = "kinoloop:progress";

/** Хранилище бывает закрыто настройками браузера. Тогда всё работает, просто место не запоминается. */
function read(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export const loadMark = (titleId: number, episode: string | null) => markOf(readProgress(read()), titleId, episode);

export function saveMark(titleId: number, episode: string | null, position: number, duration: number): void {
  // Читаем заново: в соседней вкладке могли смотреть другой фильм.
  const next = withMark(readProgress(read()), titleId, episode, position, duration, Date.now());
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    return;
  }
  // «storage» приходит только в другие вкладки.
  window.dispatchEvent(new Event(CHANGED));
}

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(CHANGED, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(CHANGED, listener);
  };
}

export function useProgress(): Progress {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  return useMemo(() => readProgress(raw), [raw]);
}
