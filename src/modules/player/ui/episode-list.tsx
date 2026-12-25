"use client";

import Link from "next/link";
import { useState } from "react";
import type { PlayableEpisode } from "@/modules/video";
import { Select } from "@/ui/select";
import { markOf, percent } from "../progress";
import { ProgressBar } from "./progress-bar";
import { useProgress } from "./progress-store";

/** Серии с видео. Показываем один сезон: бывают сериалы на тысячи серий. */
export function EpisodeList({ slug, titleId, episodes, current }: { slug: string; titleId: number; episodes: PlayableEpisode[]; current: PlayableEpisode }) {
  const progress = useProgress();
  const [season, setSeason] = useState(current.season);
  const seasons = [...new Set(episodes.map((episode) => episode.season))];
  return (
    <>
      {seasons.length > 1 && (
        <div className="mb-2">
          <Select label="Сезон" value={String(season)} onChange={(value) => setSeason(Number(value))} raised>
            {seasons.map((number) => (
              <option key={number} value={number}>
                {number} сезон
              </option>
            ))}
          </Select>
        </div>
      )}
      <ol>
        {episodes
          .filter((episode) => episode.season === season)
          .map(({ code, name }) => (
            <li key={code}>
              <Link
                href={`/watch/${slug}/${code}`}
                replace
                aria-current={code === current.code ? "page" : undefined}
                className="flex min-h-11 flex-col justify-center gap-1.5 rounded-frame px-3 py-2 transition-colors duration-200 hover:bg-surface-2 focus-visible:-outline-offset-2 aria-[current]:bg-surface-2"
              >
                <span className="line-clamp-2">{name}</span>
                <ProgressBar value={percent(markOf(progress, titleId, code))} />
              </Link>
            </li>
          ))}
      </ol>
    </>
  );
}
