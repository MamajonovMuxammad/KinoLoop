import { LogoMark } from "./logo";
import { RemoteImage } from "./remote-image";

/** Карточка 2:3. Без картинки остаётся знак сайта. */
export function Poster({
  path,
  title,
  details,
  sizes,
  eager = false,
}: {
  path: string | null;
  title: string;
  details: string[];
  sizes: string;
  /** Для карточек, которые видно сразу. */
  eager?: boolean;
}) {
  return (
    <article className="group">
      <div className="relative grid aspect-2/3 place-items-center overflow-hidden rounded-poster bg-surface text-surface-2">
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
      <h2 className="mt-3 line-clamp-2 leading-snug font-semibold text-pretty">{title}</h2>
      <p className="mt-0.5 flex flex-wrap gap-x-3 text-caption text-text-2">
        {details.map((detail) => (
          <span key={detail}>{detail}</span>
        ))}
      </p>
    </article>
  );
}
