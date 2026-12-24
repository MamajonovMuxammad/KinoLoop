import { useSyncExternalStore } from "react";

/** Постер, на который нажали: он сразу появляется на открываемой странице, пока база собирает остальное. */
type Flight = { slug: string; title: string; src: string | null };

let flight: Flight | null = null;
const listeners = new Set<() => void>();

export function startFlight(next: Flight | null) {
  flight = next;
  for (const listener of listeners) listener();
}

// «Назад» и «Вперёд» открывают не тот фильм, на который нажимали последним.
if (typeof window !== "undefined") window.addEventListener("popstate", () => startFlight(null));

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const useFlight = () => useSyncExternalStore(subscribe, () => flight, () => null);

/** Одинаковые имя и вид у карточки и постера на странице: по ним браузер понимает, что это один предмет. */
export const flightProps = (slug: string) => ({ name: `poster-${slug}`, share: "poster-flight", default: "none" }) as const;
