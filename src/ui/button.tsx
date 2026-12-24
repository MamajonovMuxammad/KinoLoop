import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ComponentProps } from "react";

type Look = { variant?: "primary" | "secondary"; icon?: LucideIcon };

const base =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 font-semibold " +
  "transition duration-200 ease-ui active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50";

const looks = {
  primary: "bg-text text-bg hover:bg-white",
  secondary: "bg-surface-2 text-text hover:brightness-125",
};

function Content({ icon: Icon, children }: Pick<Look, "icon"> & { children: React.ReactNode }) {
  return (
    <>
      {Icon && <Icon size={22} strokeWidth={1.75} aria-hidden />}
      {children}
    </>
  );
}

export function Button({
  variant = "secondary",
  icon,
  className = "",
  children,
  ...props
}: Look & ComponentProps<"button">) {
  return (
    <button type="button" className={`${base} ${looks[variant]} ${className}`} {...props}>
      <Content icon={icon}>{children}</Content>
    </button>
  );
}

export function ButtonLink({
  variant = "secondary",
  icon,
  className = "",
  children,
  ...props
}: Look & ComponentProps<typeof Link>) {
  return (
    <Link className={`${base} ${looks[variant]} ${className}`} {...props}>
      <Content icon={icon}>{children}</Content>
    </Link>
  );
}

export function IconLink({
  icon: Icon,
  label,
  ...props
}: { icon: LucideIcon; label: string } & Omit<ComponentProps<typeof Link>, "children">) {
  return (
    <Link
      aria-label={label}
      className="grid size-11 place-items-center rounded-full transition-colors duration-200 hover:bg-surface-2"
      {...props}
    >
      <Icon size={22} strokeWidth={1.75} aria-hidden />
    </Link>
  );
}
