"use client";

import SiteError from "../(site)/error";

/** Меню в плеере нет, поэтому поля страницы задаём здесь. */
export default function WatchError(props: { error: unknown; retry: () => void }) {
  return (
    <main className="px-gutter">
      <SiteError {...props} />
    </main>
  );
}
