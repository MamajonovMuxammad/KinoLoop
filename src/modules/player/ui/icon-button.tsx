import type { LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";

export const iconButton =
  "grid size-11 shrink-0 cursor-pointer place-items-center rounded-full transition duration-200 ease-ui hover:bg-white/15 active:scale-[0.97]";

export function IconButton({ icon: Icon, label, hint, className = "", ...props }: { icon: LucideIcon; label: string; hint?: string } & ComponentProps<"button">) {
  return (
    <button type="button" aria-label={label} title={hint ? `${label} (${hint})` : label} className={`${iconButton} ${className}`} {...props}>
      <Icon size={22} strokeWidth={1.75} aria-hidden />
    </button>
  );
}
