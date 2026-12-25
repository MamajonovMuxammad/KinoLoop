"use client";

import { useState, type PointerEvent } from "react";
import { formatTime, spokenTime } from "../format-time";

/** Полоса просмотра: загруженное, просмотренное и время под указателем. Клавиши обрабатывает плеер. */
export function Timeline({ time, duration, buffered, onSeek }: { time: number; duration: number; buffered: number; onSeek: (time: number) => void }) {
  /** Пока человек тянет, полоса слушается его, а не видео. */
  const [dragged, setDragged] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const shown = dragged ?? time;
  const share = (seconds: number) => `${duration ? Math.min(100, (seconds / duration) * 100) : 0}%`;
  const under = dragged ?? hovered;

  function timeAt({ currentTarget, clientX }: PointerEvent) {
    const { left, width } = currentTarget.getBoundingClientRect();
    return Math.min(1, Math.max(0, (clientX - left) / width)) * duration;
  }

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="Место в фильме"
      aria-valuemin={0}
      aria-valuemax={Math.floor(duration)}
      aria-valuenow={Math.floor(shown)}
      aria-valuetext={`${spokenTime(shown)} из ${spokenTime(duration)}`}
      className="group relative flex h-8 cursor-pointer touch-none items-center rounded-full"
      onPointerDown={(event) => {
        if (event.button !== 0 || !duration) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        setDragged(timeAt(event));
      }}
      onPointerMove={(event) => {
        if (dragged !== null) setDragged(timeAt(event));
        else if (event.pointerType === "mouse") setHovered(timeAt(event));
      }}
      onPointerUp={() => {
        if (dragged !== null) onSeek(dragged);
        setDragged(null);
      }}
      onPointerCancel={() => setDragged(null)}
      onPointerLeave={() => setHovered(null)}
    >
      <div className="relative h-[5px] w-full rounded-full bg-white/28">
        <div className="absolute inset-y-0 left-0 rounded-full bg-white/34" style={{ width: share(buffered) }} />
        <div className="absolute inset-y-0 left-0 rounded-full bg-accent" style={{ width: share(shown) }} />
        <div className="absolute top-1/2 size-[15px] -translate-1/2 rounded-full bg-white" style={{ left: share(shown) }} />
        {under !== null && duration > 0 && (
          <div
            aria-hidden
            className="pointer-events-none absolute bottom-4 -translate-x-1/2 rounded-full bg-surface px-3 py-1 text-caption tabular-nums"
            style={{ left: `clamp(28px, ${share(under)}, calc(100% - 28px))` }}
          >
            {formatTime(under)}
          </div>
        )}
      </div>
    </div>
  );
}
