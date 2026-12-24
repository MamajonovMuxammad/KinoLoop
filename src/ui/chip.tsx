import type { LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";

export const chipLook =
  "inline-flex min-h-11 items-center gap-2 rounded-full px-4.5 text-caption transition-colors duration-200";

export function Chip({
  selected = false,
  icon: Icon,
  className = "",
  children,
  ...props
}: { selected?: boolean; icon?: LucideIcon } & ComponentProps<"button">) {
  const look = selected ? "bg-accent text-bg font-semibold" : "bg-surface text-text hover:bg-surface-2";
  return (
    <button type="button" className={`${chipLook} ${look} ${className}`} {...props}>
      {children}
      {Icon && <Icon size={18} strokeWidth={1.75} aria-hidden />}
    </button>
  );
}
