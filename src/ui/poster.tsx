"use client";

import Link from "next/link";
import { useEffect, useState, ViewTransition, type ReactNode } from "react";
import { LogoMark } from "./logo";
import { nameLook } from "./name-look";
import { flightProps, startFlight, useFlight } from "./poster-flight";
import { RemoteImage } from "./remote-image";

const box = "relative grid aspect-2/3 place-items-center overflow-hidden rounded-poster bg-surface text-surface-2";

/** Карточка 2:3, ведёт на страницу фильма. Без картинки остаётся знак сайта. */
export function PosterCard({
  slug,
  path,
  title,
  details,
  sizes,
  eager = false,
  heading: Heading = "h2",
}: {
  slug: string;
  path: string | null;
  title: string;
  details: (string | null)[];
  sizes: string;
  /** Для карточек, которые видно сразу. */
  eager?: boolean;
  heading?: "h2" | "h3";
}) {
  // Имя для перелёта получает только нажатая карточка: один фильм бывает на странице дважды.
  const [flying, setFlying] = useState(false);
  useEffect(() => () => setFlying(false), []);

  const picture = (
    <div className={box}>
      <LogoMark className="size-14" />
      {path && (
        <RemoteImage
          path={path}
          sizes={sizes}
          eager={eager}
          className="object-cover transition duration-250 group-hover:brightness-110"
        />
      )}
    </div>
  );

  return (
    <article>
      <Link
        href={`/title/${slug}`}
        className="group block rounded-poster"
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey) return;
          startFlight({ slug, title, src: event.currentTarget.querySelector("img")?.currentSrc || null });
          setFlying(true);
        }}
      >
        <ViewTransition {...(flying ? flightProps(slug) : { default: "none" })}>{picture}</ViewTransition>
        <Heading className="mt-3 line-clamp-2 leading-snug font-semibold text-pretty">{title}</Heading>
        <p className="mt-0.5 flex flex-wrap gap-x-3 text-caption text-text-2">
          {details.map((detail) => detail && <span key={detail}>{detail}</span>)}
        </p>
      </Link>
    </article>
  );
}

const mainSizes = "(min-width: 768px) clamp(200px, 24vw, 320px), 56vw";

/** Постер на странице фильма. Пока грузится своя картинка, видна та, что была на карточке. */
export function MainPoster({ slug, path }: { slug: string; path: string | null }) {
  const flight = useFlight();
  const src = flight?.slug === slug ? flight.src : null;
  return (
    <ViewTransition {...flightProps(slug)}>
      <div className={`${box} bg-cover`} style={src ? { backgroundImage: `url("${src}")` } : undefined}>
        {!src && <LogoMark className="size-20" />}
        {path && <RemoteImage path={path} sizes={mainSizes} eager className="object-cover" />}
      </div>
    </ViewTransition>
  );
}

/** Каркас страницы: прилетевший постер, а если его нет, пустое место. */
export function FlightPoster() {
  const flight = useFlight();
  if (flight) return <MainPoster slug={flight.slug} path={null} />;
  return <div className="aspect-2/3 animate-skeleton rounded-poster bg-surface" />;
}

/** Название нажатого фильма, а если оно неизвестно, то `children`. */
export function FlightTitle({ children }: { children: ReactNode }) {
  const flight = useFlight();
  return flight ? <p className={nameLook(flight.title)}>{flight.title}</p> : children;
}
