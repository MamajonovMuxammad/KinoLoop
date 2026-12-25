"use client";

import { useEffect, useRef, useState } from "react";
import type { PlayableEpisode } from "@/modules/video";
import { Button } from "@/ui/button";

const SECONDS = 10;

/** Серия закончилась: отсчёт до следующей, который можно отменить. */
export function NextUp({ episode, onPlay, onCancel }: { episode: PlayableEpisode; onPlay: () => void; onCancel: () => void }) {
  const [left, setLeft] = useState(SECONDS);
  const play = useRef<HTMLButtonElement>(null);

  useEffect(() => play.current?.focus(), []);
  useEffect(() => {
    if (left === 0) return onPlay();
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left, onPlay]);

  return (
    <section aria-label="Следующая серия" className="absolute inset-0 grid place-items-center bg-black/70 px-gutter text-center">
      <div>
        <p className="text-text-2 tabular-nums">Следующая серия через {left}</p>
        <h2 className="mt-1 max-w-md text-section">{episode.name}</h2>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button ref={play} variant="primary" onClick={onPlay}>
            Включить сейчас
          </Button>
          <Button onClick={onCancel}>Отмена</Button>
        </div>
      </div>
    </section>
  );
}
