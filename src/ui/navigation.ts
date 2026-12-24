import { Bookmark, History, House, LayoutGrid, type LucideIcon } from "lucide-react";

type NavItem = { href: "/" | "/catalog" | "/favorites" | "/history"; label: string; icon: LucideIcon };

export const navItems: NavItem[] = [
  { href: "/", label: "Главная", icon: House },
  { href: "/catalog", label: "Каталог", icon: LayoutGrid },
  { href: "/favorites", label: "Избранное", icon: Bookmark },
  { href: "/history", label: "История", icon: History },
];

export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
