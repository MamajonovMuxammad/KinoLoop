import { LayoutGrid, SearchX } from "lucide-react";
import Link from "next/link";
import { getDb } from "@/db/client";
import type { TitleKind } from "@/db/enums";
import { ButtonLink } from "@/ui/button";
import { Poster } from "@/ui/poster";
import { StateMessage } from "@/ui/state-message";
import { catalogHref, defaultFilters, describeFilters, MAX_PAGE, type CatalogFilters, type FilterNames } from "../filters";
import { searchTitles } from "../search";
import { gridLook, posterSizes } from "./grid";

const cardLabels: Record<TitleKind, string> = { movie: "Фильм", tv: "Сериал" };
/** Столько карточек видно сразу на широком экране. */
const EAGER_CARDS = 6;

export async function CatalogResults({ filters, options }: { filters: CatalogFilters; options: FilterNames }) {
  const { items, total } = await searchTitles(getDb(), filters);
  if (total === 0) return <NothingFound filters={filters} options={options} />;

  const hasMore = items.length < total;
  return (
    <section aria-label="Результаты" className="pt-8">
      <p role="status" className="mb-5 text-caption text-text-2">
        Найдено: {total.toLocaleString("ru")}
      </p>
      <ul className={gridLook}>
        {items.map((item, index) => (
          <li key={item.id}>
            <Poster
              path={item.posterPath}
              title={item.name}
              details={[...(item.year ? [String(item.year)] : []), cardLabels[item.kind]]}
              sizes={posterSizes}
              eager={index < EAGER_CARDS}
            />
          </li>
        ))}
      </ul>
      {hasMore && filters.page < MAX_PAGE && (
        <div className="mt-12 flex justify-center">
          <ButtonLink href={catalogHref({ ...filters, page: filters.page + 1 })} scroll={false} replace>
            Показать ещё
          </ButtonLink>
        </div>
      )}
      {hasMore && filters.page >= MAX_PAGE && (
        <p className="mt-12 text-center text-text-2">Это не всё. Чтобы увидеть остальное, уточните поиск или фильтры.</p>
      )}
    </section>
  );
}

function NothingFound({ filters, options }: { filters: CatalogFilters; options: FilterNames }) {
  const chips = describeFilters(filters, options);

  if (chips.length === 0 && !filters.q) {
    return (
      <StateMessage
        icon={LayoutGrid}
        title="Каталог пока пуст"
        text="Фильмы и сериалы появятся здесь после первой загрузки данных."
      />
    );
  }
  if (chips.length === 0) {
    return (
      <StateMessage
        icon={SearchX}
        title={`По запросу «${filters.q}» ничего нет`}
        text="Проверьте написание или попробуйте другое название: русское или оригинальное."
        action={<ButtonLink href={catalogHref({ ...defaultFilters, sort: filters.sort })}>Очистить поиск</ButtonLink>}
      />
    );
  }
  return (
    <StateMessage
      icon={SearchX}
      title="По этим фильтрам ничего нет"
      text={
        <>
          Уберите {chips.length > 1 ? "один из фильтров" : "фильтр"}:{" "}
          {chips.map((chip, i) => (
            <span key={chip.key}>
              {i > 0 && ", "}
              <Link href={catalogHref(chip.without)} scroll={false} className="text-text underline underline-offset-4">
                {chip.label}
              </Link>
            </span>
          ))}
          .
        </>
      }
      action={
        <ButtonLink href={catalogHref({ ...defaultFilters, q: filters.q, sort: filters.sort })}>
          Сбросить фильтры
        </ButtonLink>
      }
    />
  );
}
