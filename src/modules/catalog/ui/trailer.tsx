"use client";

import { Film, X } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/ui/button";

/** Официальный ролик в обычном плеере YouTube. До нажатия с YouTube ничего не загружается, поверх плеера ничего нет. */
export function Trailer({ videoKey, name }: { videoKey: string; name: string }) {
  const panel = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        icon={Film}
        aria-haspopup="dialog"
        onClick={() => {
          setOpen(true);
          panel.current?.showModal();
        }}
      >
        Трейлер
      </Button>
      <dialog
        ref={panel}
        aria-labelledby="trailer-title"
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="sheet mt-auto w-full max-w-none rounded-t-panel bg-surface text-text md:m-auto md:w-[min(90vw,140dvh,1100px)] md:rounded-panel"
      >
        <div className="px-5 pt-3 pb-[calc(20px+env(safe-area-inset-bottom))] md:px-8 md:pt-5 md:pb-8">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="trailer-title" className="text-section">
              Трейлер
            </h2>
            <button
              type="button"
              aria-label="Закрыть трейлер"
              onClick={() => panel.current?.close()}
              className="-mr-2 grid size-11 place-items-center rounded-full transition-colors duration-200 hover:bg-surface-2"
            >
              <X size={22} strokeWidth={1.75} aria-hidden />
            </button>
          </div>
          <div className="aspect-video overflow-hidden rounded-frame bg-bg">
            {open && (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoKey)}?autoplay=1&hl=ru`}
                title={`Трейлер: ${name}`}
                allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                allowFullScreen
                // Без адреса сайта YouTube отказывается показывать ролик.
                referrerPolicy="strict-origin-when-cross-origin"
                className="size-full"
              />
            )}
          </div>
          <a
            href={`https://www.youtube.com/watch?v=${encodeURIComponent(videoKey)}`}
            target="_blank"
            rel="noreferrer"
            className="mt-2 -mb-2 inline-flex min-h-11 items-center text-caption text-text-2 underline underline-offset-4 hover:text-text"
          >
            Открыть на YouTube
          </a>
        </div>
      </dialog>
    </>
  );
}
