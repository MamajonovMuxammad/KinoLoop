"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { Chip } from "@/ui/chip";
import { Select } from "@/ui/select";
import { episodeParts, EPISODES_PER_PART, type SeasonSummary } from "../describe";

/** Больше кнопок занимают на телефоне весь экран. */
const MAX_CHIPS = 10;

export function SeasonPicker({ slug, seasons, season, part }: { slug: string; seasons: SeasonSummary[]; season: SeasonSummary; part: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // Выбор виден сразу, не дожидаясь сервера.
  const [shown, show] = useOptimistic({ season, part });

  function open(number: number, nextPart = 1) {
    const next = seasons.find((item) => item.number === number)!;
    startTransition(() => {
      show({ season: next, part: nextPart });
      router.replace(`/title/${slug}?season=${number}${nextPart > 1 ? `&part=${nextPart}` : ""}`, { scroll: false });
    });
  }

  const parts = episodeParts(shown.season.episodes);
  if (seasons.length === 1 && parts === 1) return null;

  return (
    <div className="mb-8 flex flex-wrap gap-3" aria-busy={pending}>
      {seasons.length > MAX_CHIPS && (
        <Select label="Сезон" value={String(shown.season.number)} onChange={(value) => open(Number(value))}>
          {seasons.map(({ number }) => (
            <option key={number} value={number}>
              {number} сезон
            </option>
          ))}
        </Select>
      )}
      {seasons.length > 1 && seasons.length <= MAX_CHIPS && (
        <div role="group" aria-label="Сезон" className="flex w-full flex-wrap gap-2 md:w-auto">
          {seasons.map(({ number }) => {
            const selected = number === shown.season.number;
            return (
              <Chip key={number} selected={selected} aria-pressed={selected} onClick={() => open(number)}>
                {number} сезон
              </Chip>
            );
          })}
        </div>
      )}
      {parts > 1 && (
        <Select label="Серии" value={String(shown.part)} onChange={(value) => open(shown.season.number, Number(value))}>
          {Array.from({ length: parts }, (_, i) => (
            <option key={i} value={i + 1}>
              Серии {i * EPISODES_PER_PART + 1}–{Math.min((i + 1) * EPISODES_PER_PART, shown.season.episodes)}
            </option>
          ))}
        </Select>
      )}
    </div>
  );
}
