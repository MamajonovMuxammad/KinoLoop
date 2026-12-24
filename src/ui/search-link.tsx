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

/** Если поле поиска уже на странице, просто ставит в него курсор. */
export function SearchLink() {
  return (
    <IconLink
      href={`/catalog#${SEARCH_INPUT_ID}`}
      icon={Search}
      label="Поиск"
      onClick={(event) => {
        const input = document.getElementById(SEARCH_INPUT_ID);
        if (input) {
          event.preventDefault();
          input.focus();
        } else if (!event.metaKey && !event.ctrlKey && !event.shiftKey) {
          focusRequested = true;
        }
      }}
    />
  );
}
