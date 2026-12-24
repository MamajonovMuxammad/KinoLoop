import { CircleUserRound } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { IconLink } from "./button";
import { Logo } from "./logo";
import { SearchLink } from "./search-link";
import { HeaderNav, TabBar } from "./site-nav";

/** Шапка, содержимое и нижняя панель. Плеер живёт вне этой оболочки. */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#content"
        className="fixed top-3 left-3 z-30 -translate-y-20 rounded-full bg-text px-5 py-3 font-semibold text-bg focus:translate-y-0"
      >
        Перейти к содержимому
      </a>
      <header className="site-header sticky top-0 z-20 flex items-center gap-8 px-gutter py-3">
        <Link href="/" aria-label="KinoLoop, на главную" className="flex min-h-11 items-center">
          <Logo />
        </Link>
        <HeaderNav />
        <div className="-mr-2.5 ml-auto flex gap-1">
          <SearchLink />
          <IconLink href="/login" icon={CircleUserRound} label="Профиль" />
        </div>
      </header>
      <main id="content" tabIndex={-1} className="grow px-gutter pt-5">
        {children}
      </main>
      <footer className="mt-16 flex min-h-11 px-gutter pb-[calc(var(--spacing-tabbar)+20px)] text-caption text-text-2 md:pb-8">
        <Link href="/about" className="flex min-h-11 items-center transition-colors duration-200 hover:text-text">
          О сайте
        </Link>
      </footer>
      <TabBar />
    </div>
  );
}
