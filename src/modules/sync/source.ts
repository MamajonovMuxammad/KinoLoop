import type { TitleKind } from "@/db/enums";
import type { TitleInput } from "@/modules/catalog";

export type SourceTitle = TitleInput & { adult: boolean };

export type SourcePage = {
  /** Номера подходящих записей, по убыванию популярности. */
  ids: number[];
  /** Сколько записей источник прислал всего. */
  received: number;
  lastPage: boolean;
};

/** Внешний каталог. Чтобы сменить источник, пишем другую реализацию. */
export interface CatalogSource {
  listPopular(kind: TitleKind, page: number): Promise<SourcePage>;
  /** Вышедшее после указанной даты (ГГГГ-ММ-ДД). */
  listNew(kind: TitleKind, page: number, since: string): Promise<SourcePage>;
  /** null: у источника такой записи больше нет. */
  getTitle(kind: TitleKind, id: number): Promise<SourceTitle | null>;
}

/** Ответ не похож на ожидаемый. Одна такая запись не страшна, все подряд означают смену формата. */
export class FormatError extends Error {}
