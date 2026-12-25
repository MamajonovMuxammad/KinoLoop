/** Появляется через 400 мс: короткая загрузка не должна мигать. */
export function Spinner() {
  return (
    <div role="status" aria-label="Видео загружается" className="player-spinner pointer-events-none absolute inset-0 grid place-items-center">
      <span className="size-11 animate-spin rounded-full border-3 border-white/28 border-t-text" />
    </div>
  );
}

export function WatchSkeleton() {
  return (
    <main className="fixed inset-0 bg-bg">
      <Spinner />
    </main>
  );
}
