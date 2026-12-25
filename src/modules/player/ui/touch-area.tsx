"use client";

import { useRef, useState, type PointerEvent } from "react";
import { SKIP } from "../keys";
import { hasOpenMenu } from "./menu";

const DOUBLE_TAP_MS = 300;

/**
 * Весь кадр под кнопками. Мышь: щелчок ставит паузу, двойной открывает полный экран.
 * Касание: одиночное показывает и прячет управление, двойное в левой или правой трети перематывает.
 */
export function TouchArea({
  onToggle, onFullscreen, onSkip, onTap,
}: {
  onToggle: () => void;
  onFullscreen: () => void;
  onSkip: (by: number) => void;
  onTap: () => void;
}) {
  const lastTap = useRef({ at: -Infinity, side: 0 });
  /** Нажатие мимо открытого меню только закрывает его. */
  const closedMenu = useRef(false);
  const pointer = useRef("mouse");
  const [skipped, setSkipped] = useState({ side: 0, count: 0 });

  function sideOf({ currentTarget, clientX }: PointerEvent) {
    const { left, width } = currentTarget.getBoundingClientRect();
    const share = (clientX - left) / width;
    return share < 1 / 3 ? -1 : share > 2 / 3 ? 1 : 0;
  }

  function tap(event: PointerEvent) {
    const side = sideOf(event);
    const isDouble = side !== 0 && side === lastTap.current.side && event.timeStamp - lastTap.current.at < DOUBLE_TAP_MS;
    lastTap.current = { at: event.timeStamp, side };
    if (!isDouble) return onTap();
    onSkip(side * SKIP);
    setSkipped(({ count }) => ({ side, count: count + 1 }));
  }

  return (
    <div
      data-testid="touch-area"
      className="absolute inset-0"
      onPointerDown={(event) => {
        closedMenu.current = hasOpenMenu();
        pointer.current = event.pointerType;
      }}
      onPointerUp={(event) => {
        if (closedMenu.current || event.button !== 0) return;
        if (event.pointerType === "mouse") onToggle();
        else tap(event);
      }}
      // Двойное касание браузер тоже считает двойным щелчком.
      onDoubleClick={() => pointer.current === "mouse" && onFullscreen()}
    >
      {skipped.side !== 0 && (
        <p
          key={skipped.count}
          aria-hidden
          className={`animate-skipped absolute top-1/2 w-1/3 -translate-y-1/2 text-center font-semibold ${skipped.side < 0 ? "left-0" : "right-0"}`}
        >
          {skipped.side < 0 ? "−10 секунд" : "+10 секунд"}
        </p>
      )}
    </div>
  );
}
