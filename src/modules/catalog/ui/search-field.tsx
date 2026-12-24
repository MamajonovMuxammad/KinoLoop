"use client";

import { Search } from "lucide-react";
import { useEffect, useRef } from "react";
import { SEARCH_INPUT_ID, takeSearchFocusRequest } from "@/ui/search-link";

const SEARCH_DELAY_MS = 300;

/** Поле пишет в адрес с задержкой и не теряет буквы, пока сервер отвечает. */
export function SearchField({
  saved,
  onSearch,
}: {
  /** Запрос из адреса страницы. */
  saved: string;
  /** Возвращает true, если адрес сменится. */
  onSearch: (q: string) => boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const sent = useRef(new Set<string>());
  const shown = useRef(saved);
  // Отложенный поиск должен видеть фильтры на момент отправки, а не на момент ввода.
  const search = useRef(onSearch);

  useEffect(() => {
    search.current = onSearch;
  });

  useEffect(() => {
    if (shown.current === saved) return;
    shown.current = saved;
    // Адрес изменили не мы («Назад», сброс): показываем то, что в адресе.
    if (!sent.current.delete(saved) && input.current) input.current.value = saved;
  }, [saved]);

  useEffect(() => {
    // Человек мог начать печатать до загрузки скриптов: ищем то, что уже в поле.
    // Пауза нужна и здесь: слово может быть ещё не дописано.
    if (input.current && input.current.value.trim() !== shown.current) {
      timer.current = setTimeout(() => input.current?.form?.requestSubmit(), SEARCH_DELAY_MS);
    }
    const focusIfRequested = () => {
      if (takeSearchFocusRequest()) input.current?.focus();
    };
    focusIfRequested();
    // Лупу могли нажать до загрузки скриптов: тогда меняется только #search в адресе.
    window.addEventListener("hashchange", focusIfRequested);
    return () => {
      window.removeEventListener("hashchange", focusIfRequested);
      clearTimeout(timer.current);
    };
  }, []);

  function scheduleSubmit() {
    clearTimeout(timer.current);
    timer.current = setTimeout(submit, SEARCH_DELAY_MS);
  }

  function submit() {
    clearTimeout(timer.current);
    const q = input.current?.value.trim() ?? "";
    if (search.current(q)) sent.current.add(q);
  }

  return (
    <form
      role="search"
      action="/catalog"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="relative w-full md:w-96"
    >
      <Search
        size={20}
        strokeWidth={1.75}
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-4.5 -translate-y-1/2 text-text-2"
      />
      <input
        ref={input}
        id={SEARCH_INPUT_ID}
        type="search"
        name="q"
        defaultValue={saved}
        maxLength={80}
        aria-label="Поиск фильмов и сериалов"
        placeholder="Название фильма или сериала"
        autoComplete="off"
        enterKeyHint="search"
        onChange={scheduleSubmit}
        className="h-12 w-full rounded-full bg-surface pr-5 pl-12 placeholder:text-text-2"
      />
    </form>
  );
}
