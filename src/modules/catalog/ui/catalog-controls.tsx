"use client";

import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useOptimistic, useRef, useTransition, type ReactNode } from "react";
import { Button } from "@/ui/button";
import { Chip } from "@/ui/chip";
import {
  ageLabel, ages, catalogHref, defaultFilters, describeFilters, kindLabels, ratingLabel, ratings, sortLabels, sorts,
  type CatalogFilters, type FilterNames,
} from "../filters";
import { SearchField } from "./search-field";

const kinds = [
  { kind: null, label: "Всё" },
  { kind: "movie", label: kindLabels.movie },
  { kind: "tv", label: kindLabels.tv },
] as const;

export function CatalogControls({
  filters: saved,
  options,
}: {
  filters: CatalogFilters;
  options: FilterNames & { years: number[]; hasVideo: boolean };
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // Выбор виден сразу, не дожидаясь сервера.
  const [filters, showFilters] = useOptimistic(saved);
  // Два нажатия могут прийти до перерисовки: второе должно видеть результат первого.
  const latest = useRef(filters);
  useEffect(() => {
    latest.current = filters;
  }, [filters]);
  const panel = useRef<HTMLDialogElement>(null);

  function apply(change: Partial<CatalogFilters>, method: "push" | "replace" = "push") {
    const next = { ...latest.current, page: 1, ...change };
    latest.current = next;
    startTransition(() => {
      showFilters(next);
      router[method](catalogHref(next), { scroll: false });
    });
  }

  function searchFor(q: string) {
    if (q === latest.current.q) return false;
    apply({ q }, "replace");
    return true;
  }

  // Вид выбирают переключателем рядом, поэтому отдельная метка для него не нужна.
  const chips = describeFilters(filters, options).filter((chip) => chip.key !== "kind");
  function toggleGenre(slug: string) {
    const { genres } = latest.current;
    apply({ genres: genres.includes(slug) ? genres.filter((g) => g !== slug) : [...genres, slug] });
  }

  return (
    <div className="mt-5" aria-busy={pending}>
      <div className="flex flex-wrap gap-3">
        <SearchField saved={saved.q} onSearch={searchFor} />
        <div role="group" aria-label="Что показать" className="flex w-full gap-0.5 rounded-full bg-surface p-0.5 md:w-auto">
          {kinds.map(({ kind, label }) => (
            <button
              key={label}
              type="button"
              aria-pressed={filters.kind === kind}
              onClick={() => apply({ kind })}
              className={`min-h-11 rounded-full px-5 transition-colors duration-200 max-md:flex-1 max-md:px-2 ${
                filters.kind === kind ? "bg-surface-2 font-semibold text-text" : "text-text-2 hover:text-text"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {/* На телефоне сортировка занимает остаток строки и не переносится. На самых узких прячем значок и уменьшаем текст. */}
        <div className="flex w-full gap-3 max-[359px]:gap-2 max-[359px]:text-caption md:w-auto max-[359px]:[&>button>svg]:hidden">
          <Button icon={SlidersHorizontal} className="max-md:px-5 max-[359px]:px-4" aria-haspopup="dialog" onClick={() => panel.current?.showModal()}>
            Фильтры
            {chips.length > 0 && (
              <span className="text-accent">
                {chips.length}
                <span className="sr-only"> выбрано</span>
              </span>
            )}
          </Button>
          <Select label="Сортировка" value={filters.sort} onChange={(sort) => apply({ sort: sort as CatalogFilters["sort"] })}>
            {sorts.map((sort) => (
              <option key={sort} value={sort}>
                {sortLabels[sort]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {chips.length > 0 && (
        <ul aria-label="Выбранные фильтры" className="mt-4 flex flex-wrap gap-2">
          {chips.map((chip) => (
            <li key={chip.key}>
              <Chip selected icon={X} aria-label={`Убрать фильтр: ${chip.label}`} onClick={() => apply(chip.without)}>
                {chip.label}
              </Chip>
            </li>
          ))}
        </ul>
      )}

      <dialog
        ref={panel}
        aria-labelledby="filters-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="sheet mt-auto max-h-[85dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-panel bg-surface text-text md:m-auto md:max-w-2xl md:rounded-panel"
      >
        <div className="px-5 pt-5 md:px-8 md:pt-8">
          <div className="mb-5 flex items-center justify-between">
            <h2 id="filters-title" className="text-section">
              Фильтры
            </h2>
            <button
              type="button"
              aria-label="Закрыть фильтры"
              onClick={() => panel.current?.close()}
              className="-mr-2 grid size-11 place-items-center rounded-full transition-colors duration-200 hover:bg-surface-2"
            >
              <X size={22} strokeWidth={1.75} aria-hidden />
            </button>
          </div>

          <div className="grid gap-8">
            {(options.hasVideo || filters.video) && (
              <ChoiceGroup title="Просмотр">
                <Choice selected={filters.video} onClick={() => apply({ video: !filters.video })}>
                  Есть видео
                </Choice>
              </ChoiceGroup>
            )}
            {options.genres.length > 0 && (
              <ChoiceGroup title="Жанр">
                {options.genres.map(({ slug, name }) => (
                  <Choice key={slug} selected={filters.genres.includes(slug)} onClick={() => toggleGenre(slug)}>
                    {name}
                  </Choice>
                ))}
              </ChoiceGroup>
            )}
            <div className="grid gap-8 md:grid-cols-2 md:gap-5">
              <Field title="Страна">
                <Select label="Страна" raised value={filters.country ?? ""} onChange={(country) => apply({ country: country || null })}>
                  <option value="">Любая</option>
                  {options.countries.map(({ code, name }) => (
                    <option key={code} value={code}>
                      {name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field title="Год">
                <Select label="Год" raised value={filters.year ? String(filters.year) : ""} onChange={(year) => apply({ year: year ? Number(year) : null })}>
                  <option value="">Любой</option>
                  {options.years.map((year) => (
                    <option key={year}>{year}</option>
                  ))}
                </Select>
              </Field>
            </div>
            <ChoiceGroup title="Оценка">
              {ratings.map((rating) => (
                <Choice
                  key={rating}
                  label={ratingLabel(rating)}
                  selected={filters.rating === rating}
                  onClick={() => apply({ rating: filters.rating === rating ? null : rating })}
                >
                  От {rating}
                </Choice>
              ))}
            </ChoiceGroup>
            <ChoiceGroup title="Возрастной рейтинг">
              {ages.map((age) => (
                <Choice key={age} selected={filters.age === age} onClick={() => apply({ age: filters.age === age ? null : age })}>
                  {ageLabel(age)}
                </Choice>
              ))}
            </ChoiceGroup>
          </div>

          <div className="sticky bottom-0 mt-5 flex gap-3 bg-surface pt-3 pb-[calc(20px+env(safe-area-inset-bottom))] md:pb-8">
            <Button variant="primary" onClick={() => panel.current?.close()}>
              Показать
            </Button>
            {chips.length > 0 && (
              <Button onClick={() => apply({ ...defaultFilters, q: filters.q, kind: filters.kind, sort: filters.sort })}>
                Сбросить фильтры
              </Button>
            )}
          </div>
        </div>
      </dialog>
    </div>
  );
}

function Field({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="mb-3 font-semibold">{title}</h3>
      {children}
    </div>
  );
}

function ChoiceGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={title}>
      <Field title={title}>
        <div className="flex flex-wrap gap-2">{children}</div>
      </Field>
    </div>
  );
}

function Choice({
  label,
  selected,
  onClick,
  children,
}: {
  label?: string;
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Chip aria-label={label} selected={selected} aria-pressed={selected} onClick={onClick} className={selected ? "" : "bg-surface-2 hover:brightness-125"}>
      {children}
    </Chip>
  );
}

function Select({
  label,
  value,
  onChange,
  raised = false,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Внутри панели: светлее фона панели и во всю ширину. */
  raised?: boolean;
  children: ReactNode;
}) {
  return (
    <span className={`relative inline-flex ${raised ? "w-full" : "max-md:flex-1"}`}>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`h-12 cursor-pointer appearance-none truncate rounded-full pl-5 transition-colors duration-200 ${raised ? "w-full bg-surface-2 pr-11" : "bg-surface pr-11 hover:bg-surface-2 max-md:w-full max-md:pr-9 max-[359px]:pl-4"}`}
      >
        {children}
      </select>
      <ChevronDown
        size={18}
        strokeWidth={1.75}
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-text-2"
      />
    </span>
  );
}
