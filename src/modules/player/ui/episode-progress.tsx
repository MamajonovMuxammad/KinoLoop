"use client";

import { markOf, percent } from "../progress";
import { ProgressBar } from "./progress-bar";
import { useProgress } from "./progress-store";

export function EpisodeProgress({ titleId, code, className }: { titleId: number; code: string; className?: string }) {
  return <ProgressBar value={percent(markOf(useProgress(), titleId, code))} className={className} />;
}
