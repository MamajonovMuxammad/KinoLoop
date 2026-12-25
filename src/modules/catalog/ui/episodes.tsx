import Link from "next/link";
import { Suspense } from "react";
import { getDb } from "@/db/client";
import { EpisodeProgress } from "@/modules/player/ui";
import { Frame } from "@/ui/frame";
import { episodeName, EPISODES_PER_PART, formatDate, formatMinutes, pickPart, pickSeason, plural, type SeasonSummary } from "../describe";
import { getEpisodes, type TitlePage } from "../title";
import { SeasonPicker } from "./season-picker";

const list = "grid gap-5 sm:grid-cols-[repeat(auto-fill,minmax(230px,1fr))] sm:gap-y-8";
/** На телефоне кадр слева и текст справа, иначе сто серий занимают десятки экранов. */
const item = "relative flex items-center gap-4 sm:block";

type SeasonsProps = {
  title: TitlePage;
  params: Record<string, string | string[] | undefined>;
  /** Серии, у которых есть видео: «s1e5». */
  playable: string[];
};

export function Seasons({ title, params, playable }: SeasonsProps) {
  const season = pickSeason(title.seasons, params.season);
  if (!season) return null;
  const part = pickPart(season.episodes, params.part);

  return (
    <section aria-labelledby="seasons" className="mt-16">
      <h2 id="seasons" className="mb-5 text-section">
        {title.seasons.length > 1 ? "Сезоны и серии" : "Серии"}
      </h2>
      <SeasonPicker slug={title.slug} seasons={title.seasons} season={season} part={part} />
      <Suspense key={`${season.number}-${part}`} fallback={<EpisodesSkeleton count={Math.min(season.episodes, 12)} />}>
        <Episodes title={title} season={season} part={part} playable={new Set(playable)} />
      </Suspense>
    </section>
  );
}

async function Episodes({
  title,
  season,
  part,
  playable,
}: {
  title: TitlePage;
  season: SeasonSummary;
  part: number;
  playable: Set<string>;
}) {
  const episodes = await getEpisodes(getDb(), title.id, season.number, part);
  const today = new Date().toISOString().slice(0, 10);
  // Сетка почти пустых рамок только мешает, тогда показываем один текст.
  const hasFrames = episodes.filter((episode) => episode.stillPath).length * 2 >= episodes.length;

  return (
    <>
      <p role="status" className="sr-only">
        {season.number} сезон, {season.episodes} {plural(season.episodes, ["серия", "серии", "серий"])}
      </p>
      <ol className={`${list} ${hasFrames ? "" : "grid-cols-2"}`} start={(part - 1) * EPISODES_PER_PART + 1}>
        {episodes.map(({ id, number, name, minutes, airDate, stillPath }) => {
          const code = `s${season.number}e${number}`;
          const canWatch = playable.has(code);
          return (
            <li key={id} className={item}>
              {hasFrames && (
                <div className="w-34 shrink-0 sm:mb-3 sm:w-auto">
                  <Frame path={stillPath} sizes="(min-width: 640px) 300px, 136px" />
                </div>
              )}
              <div className="min-w-0">
                <h3 className="line-clamp-2 leading-snug font-semibold wrap-break-word">
                  {canWatch ? (
                    // Нажимается вся карточка серии.
                    <Link
                      href={`/watch/${title.slug}/${code}`}
                      className="after:absolute after:inset-0 after:rounded-frame focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-3"
                    >
                      {episodeName(number, name)}
                    </Link>
                  ) : (
                    episodeName(number, name)
                  )}
                </h3>
                <p className="mt-0.5 flex flex-wrap gap-x-3 text-caption text-text-2">
                  {minutes && <span>{formatMinutes(minutes)}</span>}
                  {airDate && <span>{airDate > today ? `Выйдет ${formatDate(airDate)}` : formatDate(airDate)}</span>}
                </p>
                {canWatch && <EpisodeProgress titleId={title.id} code={code} className="mt-2" />}
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}

function EpisodesSkeleton({ count }: { count: number }) {
  return (
    <div role="status" aria-label="Серии загружаются" className={list}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={item}>
          <div className="aspect-video w-34 shrink-0 animate-skeleton rounded-frame bg-surface sm:w-auto" />
          <div className="grow">
            <div className="h-4 w-3/5 animate-skeleton rounded-frame bg-surface sm:mt-3" />
            <div className="mt-2 h-3.5 w-2/5 animate-skeleton rounded-frame bg-surface" />
          </div>
        </div>
      ))}
    </div>
  );
}
