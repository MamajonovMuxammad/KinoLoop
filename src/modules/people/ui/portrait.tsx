import { RemoteImage } from "@/ui/remote-image";
import { initials } from "../initials";

/** Фото, а если его нет или оно не загрузилось, инициалы. */
export function Portrait({ name, path, sizes, important, className }: { name: string; path: string | null; sizes: string; important?: boolean; className: string }) {
  return (
    <div className={`relative grid place-items-center overflow-hidden bg-surface text-text-2 ${className}`}>
      <span aria-hidden>{initials(name)}</span>
      {path && <RemoteImage path={path} sizes={sizes} important={important} className="object-cover" />}
    </div>
  );
}
