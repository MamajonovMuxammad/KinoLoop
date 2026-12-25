export const SKIP = 10;

export type KeyAction =
  | { type: "toggle" | "fullscreen" | "mute" | "subtitles" | "next" }
  | { type: "skip" | "volume"; by: number }
  | { type: "jump"; to: number };

const actions: Record<string, KeyAction> = {
  Space: { type: "toggle" },
  KeyK: { type: "toggle" },
  ArrowLeft: { type: "skip", by: -SKIP },
  KeyJ: { type: "skip", by: -SKIP },
  ArrowRight: { type: "skip", by: SKIP },
  KeyL: { type: "skip", by: SKIP },
  ArrowUp: { type: "volume", by: 0.1 },
  ArrowDown: { type: "volume", by: -0.1 },
  KeyF: { type: "fullscreen" },
  KeyM: { type: "mute" },
  KeyC: { type: "subtitles" },
  KeyN: { type: "next" },
};

type Press = Pick<KeyboardEvent, "code" | "ctrlKey" | "altKey" | "metaKey" | "shiftKey">;

/** Смотрим на место клавиши, а не на букву: так всё работает и в русской раскладке. */
export function keyAction({ code, ctrlKey, altKey, metaKey, shiftKey }: Press): KeyAction | null {
  if (ctrlKey || altKey || metaKey || shiftKey) return null;
  const digit = /^(?:Digit|Numpad)(\d)$/.exec(code)?.[1];
  if (digit) return { type: "jump", to: Number(digit) / 10 };
  return actions[code] ?? null;
}
