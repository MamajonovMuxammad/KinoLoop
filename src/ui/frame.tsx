import { LogoMark } from "./logo";
import { RemoteImage } from "./remote-image";

/** Кадр 16:9. Без картинки остаётся знак сайта. */
export function Frame({ path, sizes, alt }: { path: string | null; sizes: string; alt?: string }) {
  return (
    <div className="relative grid aspect-video place-items-center overflow-hidden rounded-frame bg-surface text-surface-2">
      <LogoMark className="size-10" />
      {path && <RemoteImage path={path} sizes={sizes} alt={alt} className="object-cover" />}
    </div>
  );
}
