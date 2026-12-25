import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { getDb } from "@/db/client";
import { siteUrl } from "@/env";
import { getCast } from "@/modules/people";
import { CastShelf } from "@/modules/people/ui";
import { WatchButton } from "@/modules/player/ui";
import { getTitleVideo } from "@/modules/video";
import { Frame } from "@/ui/frame";
import { nameLook } from "@/ui/name-look";
import { FlightPoster, FlightTitle, MainPoster, PosterCard } from "@/ui/poster";
import { RemoteImage } from "@/ui/remote-image";
import { Shelf } from "@/ui/shelf";
import { formatAge, formatDate, formatGenres, formatMinutes, formatRating, plural } from "../describe";
import { titleJsonLd, toJsonLd } from "../json-ld";
import { getRelated, type TitlePage } from "../title";
import { cardDetails } from "./card-details";
import { Seasons } from "./episodes";
import { loadTitle } from "./load";
import { Trailer } from "./trailer";

export async function TitleView({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const title = await loadTitle((await params).slug);
  if (!title) notFound();
  const [cast, { parts, similar }, video, query] = await Promise.all([
    getCast(getDb(), title.id),
    getRelated(getDb(), title),
    getTitleVideo(getDb(), title.id),
    searchParams,
  ]);

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd(titleJsonLd(title, cast, siteUrl)) }} />
      <Hero
        backdrop={title.backdropPath && <RemoteImage path={title.backdropPath} sizes="100vw" important className="object-cover object-top" />}
        poster={<MainPoster slug={title.slug} path={title.posterPath} />}
      >
        <h1 className={nameLook(title.name)}>{title.name}</h1>
        {title.originalName !== title.name && <p className="mt-3 text-text-2">{title.originalName}</p>}
        <Facts title={title} />
        {/* На телефоне кнопки выше описания: под длинным текстом их не видно. */}
        <div className="flex flex-col md:flex-col-reverse">
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 empty:hidden md:mt-8">
            {video.available && <WatchButton slug={title.slug} titleId={title.id} episodes={video.episodes} />}
            {title.trailerKey && <Trailer videoKey={title.trailerKey} name={title.name} />}
            {!video.available && <p className="text-text-2">Видео пока нет</p>}
            <VideoSource kind={title.kind} {...video} />
          </div>
          {title.overview && <p className="mt-5 max-w-[62ch] text-pretty">{title.overview}</p>}
        </div>
      </Hero>

      <Seasons title={title} params={query} playable={video.episodes} />
      <CastShelf cast={cast} />
      {title.stills.length > 0 && (
        <Shelf title="Кадры">
          {title.stills.map((path, index) => (
            <li key={path} className="w-[clamp(250px,26vw,350px)]">
              <Frame path={path} sizes="(min-width: 1024px) 26vw, 270px" alt={`Кадр ${index + 1} из ${title.stills.length}`} />
            </li>
          ))}
        </Shelf>
      )}
      <Posters title="Части серии" items={parts} />
      <Posters title={title.kind === "movie" ? "Похожие фильмы" : "Похожие сериалы"} items={similar} />
    </article>
  );
}

function Facts({ title }: { title: TitlePage }) {
  const rating = formatRating(title.rating, title.votes);
  const minutes = formatMinutes(title.minutes);
  const { length: seasons } = title.seasons;
  const facts = [
    title.releaseDate && title.releaseDate > new Date().toISOString().slice(0, 10) ? `Выйдет ${formatDate(title.releaseDate)}` : title.year,
    title.countries.join(", "),
    seasons > 0 && `${seasons} ${plural(seasons, ["сезон", "сезона", "сезонов"])}`,
    title.ongoing && "Ещё выходит",
    minutes && (title.kind === "tv" ? `Серия ${minutes}` : minutes),
    formatAge(title.ageLabel, title.ageCountry),
    formatGenres(title.genres),
  ];
  return (
    <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-caption text-text-2">
      {rating && <li className="font-semibold text-text">{rating}</li>}
      {facts.map((fact) => fact && <li key={fact}>{fact}</li>)}
    </ul>
  );
}

/** Кто разрешил показ. Свободные лицензии требуют называть автора. */
function VideoSource({ kind, isTest, licenses }: Awaited<ReturnType<typeof getTitleVideo>> & Pick<TitlePage, "kind">) {
  if (licenses.length === 0) return null;
  return (
    <p className="w-full text-caption text-text-2">
      {isTest ? `Тестовое видео, не сам ${kind === "movie" ? "фильм" : "сериал"}: ` : "Видео: "}
      {licenses.map(({ text, url }, i) => (
        <span key={`${text}${url}`}>
          {i > 0 && "; "}
          <a href={url} target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-text">
            {text}
          </a>
        </span>
      ))}
    </p>
  );
}

function Posters({ title, items }: { title: string; items: Awaited<ReturnType<typeof getRelated>>["similar"] }) {
  if (items.length === 0) return null;
  return (
    <Shelf title={title}>
      {items.map((item) => (
        <li key={item.id} className="w-35 md:w-[clamp(150px,17vw,236px)]">
          <PosterCard
            heading="h3"
            slug={item.slug}
            path={item.posterPath}
            title={item.name}
            details={cardDetails(item)}
            sizes="(min-width: 768px) 17vw, 140px"
          />
        </li>
      ))}
    </Shelf>
  );
}

/** Кадр уходит в чёрный, поверх него постер и данные. Кадр начинается под прозрачной шапкой. */
function Hero({ backdrop, poster, children }: { backdrop?: ReactNode; poster: ReactNode; children: ReactNode }) {
  return (
    <div className="relative -mx-gutter -mt-[calc(var(--spacing-header)+20px)] grid gap-x-[clamp(24px,4vw,64px)] gap-y-6 px-gutter pt-[52vw] md:grid-cols-[clamp(200px,24vw,320px)_minmax(0,1fr)] md:pt-[min(30vw,400px)]">
      <div className="title-backdrop absolute inset-x-0 top-0 h-[78vw] md:h-[min(52vw,700px)]">{backdrop}</div>
      <div className="relative w-[56%] md:w-auto">{poster}</div>
      {/* Короткий текст прижат к низу постера, длинный уходит ниже него. */}
      <div className="relative min-w-0 self-end">{children}</div>
    </div>
  );
}

export function TitleSkeleton() {
  const bone = "animate-skeleton rounded-frame bg-surface";
  return (
    <div role="status" aria-label="Страница загружается">
      <Hero poster={<FlightPoster />}>
        <FlightTitle>
          <span className={`${bone} block h-12 w-4/5 max-w-lg`} />
        </FlightTitle>
        <div className={`${bone} mt-5 h-4 w-3/5 max-w-sm`} />
        <div className={`${bone} mt-6 h-20 max-w-xl`} />
        <div className={`${bone} mt-8 h-12 w-36 rounded-full`} />
      </Hero>
    </div>
  );
}
