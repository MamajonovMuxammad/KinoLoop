import type { TitleInput } from "@/modules/catalog";
import { slugify } from "@/db/slugify";

const NAMES: Record<number, string> = {
  28: "Боевик", 12: "Приключения", 16: "Мультфильм", 35: "Комедия", 80: "Криминал", 99: "Документальный", 18: "Драма",
  10751: "Семейный", 14: "Фэнтези", 36: "История", 27: "Ужасы", 10402: "Музыка", 9648: "Детектив", 10749: "Мелодрама",
  878: "Фантастика", 10770: "Телефильм", 53: "Триллер", 10752: "Военный", 37: "Вестерн",
  10762: "Детский", 10766: "Мыльная опера",
};

/** Сдвоенные жанры сериалов раскладываем на обычные, чтобы фильтр был общим с фильмами. */
const SPLIT: Record<number, number[]> = { 10759: [28, 12], 10765: [878, 14], 10768: [10752] };

export function toGenres(raw: { id: number; name: string }[]): TitleInput["genres"] {
  const names = new Map<number, string>();
  for (const { id, name } of raw) {
    for (const own of SPLIT[id] ?? [id]) names.set(own, NAMES[own] ?? name);
  }
  return [...names].map(([id, name]) => ({ id, name, slug: slugify(name) || String(id) }));
}
