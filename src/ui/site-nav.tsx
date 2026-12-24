"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ComponentType } from "react";
import { isActivePath, navItems } from "./navigation";

/** У страниц с меняющимся адресом он известен не сразу. До этого меню видно, но без подсветки. */
function withPathname(Nav: ComponentType<{ pathname: string }>) {
  function Current() {
    return <Nav pathname={usePathname()} />;
  }
  return function WithPathname() {
    return (
      <Suspense fallback={<Nav pathname="" />}>
        <Current />
      </Suspense>
    );
  };
}

function HeaderLinks({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="Разделы" className="hidden md:flex md:gap-2">
      {navItems.map(({ href, label }) => {
        const active = isActivePath(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-11 items-center px-3 text-caption transition-colors duration-200 hover:text-text ${
              active ? "font-semibold text-text" : "text-text-2"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function Tabs({ pathname }: { pathname: string }) {
  return (
    <nav
      aria-label="Разделы"
      className="site-tabbar fixed inset-x-0 bottom-0 z-20 grid h-tabbar grid-cols-4 bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {navItems.map(({ href, label, icon: Icon }) => {
        const active = isActivePath(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex flex-col items-center justify-center gap-1 text-tab -outline-offset-2 ${
              active ? "font-semibold text-text" : "text-text-2"
            }`}
          >
            <Icon size={22} strokeWidth={1.75} aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export const HeaderNav = withPathname(HeaderLinks);
export const TabBar = withPathname(Tabs);
