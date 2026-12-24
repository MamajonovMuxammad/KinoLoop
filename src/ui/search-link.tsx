"use client";

import { Search } from "lucide-react";
import { IconLink } from "./button";

export const SEARCH_INPUT_ID = "search";

let focusRequested = false;

/** Просили ли поставить курсор в поиск: по нажатию на лупу или ссылкой с #search. */
export function takeSearchFocusRequest(): boolean {
  const requested = focusRequested || location.hash === `#${SEARCH_INPUT_ID}`;
  focusRequested = false;
  return requested;
}

/** Если поле поиска уже видно, просто ставит в него курсор. */
export function SearchLink() {
  return (
    <IconLink
      href={`/catalog#${SEARCH_INPUT_ID}`}
      icon={Search}
      label="Поиск"
      onClick={(event) => {
        // Поле бывает в странице, но скрыто: каталог ещё загружается или остался в памяти от прошлого перехода.
        const input = document.getElementById(SEARCH_INPUT_ID);
        if (input?.checkVisibility()) {
          event.preventDefault();
          input.focus();
          return;
        }
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        // Поле поставит курсор само, когда появится.
        focusRequested = true;
        // Каталог уже открыт: переход сбросил бы фильтры из адреса.
        if (location.pathname === "/catalog") event.preventDefault();
      }}
    />
  );
}
