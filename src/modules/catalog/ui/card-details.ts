import type { TitleKind } from "@/db/enums";

const kindNames: Record<TitleKind, string> = { movie: "Фильм", tv: "Сериал" };

/** Подпись под карточкой. */
export const cardDetails = ({ year, kind }: { year: number | null; kind: TitleKind }) => [year ? String(year) : null, kindNames[kind]];
