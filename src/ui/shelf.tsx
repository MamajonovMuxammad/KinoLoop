"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

/** Ряд, который листается вбок. С мышью листают стрелками, пальцем просто сдвигают. */
export function Shelf({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  const rail = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: true });

  useEffect(() => {
    const list = rail.current!;
    const update = () => {
      const start = list.scrollLeft <= 1;
      const end = list.scrollLeft + list.clientWidth >= list.scrollWidth - 1;
      setEdge((known) => (known.start === start && known.end === end ? known : { start, end }));
    };
    const observer = new ResizeObserver(update);
    observer.observe(list);
    list.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      list.removeEventListener("scroll", update);
    };
  }, []);

  const scroll = (direction: 1 | -1) => rail.current!.scrollBy({ left: direction * rail.current!.clientWidth * 0.8 });

  return (
    <section aria-labelledby={id} className="mt-16">
      <div className="mb-5 flex min-h-11 items-center justify-between gap-4">
        <h2 id={id} className="text-section">
          {title}
        </h2>
        {!(edge.start && edge.end) && (
          <div className="-mr-2.5 hidden gap-1 [@media(hover:hover)]:flex">
            <Arrow label={`${title}: назад`} disabled={edge.start} onClick={() => scroll(-1)}>
              <ChevronLeft size={22} strokeWidth={1.75} aria-hidden />
            </Arrow>
            <Arrow label={`${title}: вперёд`} disabled={edge.end} onClick={() => scroll(1)}>
              <ChevronRight size={22} strokeWidth={1.75} aria-hidden />
            </Arrow>
          </div>
        )}
      </div>
      {/* Отступ сверху и снизу, чтобы рамка фокуса не обрезалась. */}
      <ul
        ref={rail}
        className="-mx-gutter flex scroll-px-gutter snap-x gap-5 overflow-x-auto overscroll-x-contain px-gutter py-1 [scrollbar-width:none] motion-safe:scroll-smooth *:flex-none *:snap-start"
      >
        {children}
      </ul>
    </section>
  );
}

function Arrow({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      // Не disabled: иначе на краю ряда теряется фокус клавиатуры.
      aria-disabled={disabled}
      onClick={disabled ? undefined : onClick}
      className="grid size-11 place-items-center rounded-full transition-colors duration-200 hover:bg-surface-2 aria-disabled:cursor-default aria-disabled:bg-transparent aria-disabled:text-text-2 aria-disabled:opacity-50"
    >
      {children}
    </button>
  );
}
