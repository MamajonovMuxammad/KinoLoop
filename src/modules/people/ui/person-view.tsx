import { notFound } from "next/navigation";
import type { CreditRole } from "@/db/enums";
import { PosterCard } from "@/ui/poster";
import { gridLook, posterSizes } from "@/ui/poster-grid";
import { loadPerson } from "./load";
import { Portrait } from "./portrait";

const roleTitles: Record<CreditRole, string> = {
  actor: "Роли",
  director: "Режиссёрские работы",
  creator: "Созданные сериалы",
};
/** Столько карточек видно сразу. */
const EAGER_CARDS = 6;

export async function PersonView({ params }: { params: Promise<{ slug: string }> }) {
  const person = await loadPerson((await params).slug);
  if (!person) notFound();

  return (
    <>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:gap-8">
        <Portrait
          name={person.name}
          path={person.photoPath}
          sizes="200px"
          important
          className="aspect-2/3 w-36 shrink-0 rounded-poster text-page sm:w-50"
        />
        <div className="min-w-0">
          <h1 className="text-page wrap-break-word">{person.name}</h1>
          {person.originalName !== person.name && <p className="mt-1 text-text-2">{person.originalName}</p>}
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-caption text-text-2">
            {person.work.map(({ role, titles }) => (
              <li key={role}>
                {roleTitles[role]}: {titles.length}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {person.work.length === 0 && <p className="mt-16 text-text-2">Фильмов с этим человеком в каталоге пока нет.</p>}
      {person.work.map(({ role, titles }, index) => (
        <section key={role} aria-labelledby={`work-${role}`} className="mt-16">
          <h2 id={`work-${role}`} className="mb-5 text-section">
            {roleTitles[role]}
          </h2>
          <ul className={gridLook}>
            {titles.map((title, position) => (
              <li key={title.id}>
                <PosterCard
                  heading="h3"
                  slug={title.slug}
                  path={title.posterPath}
                  title={title.name}
                  details={[title.year ? String(title.year) : null, title.character]}
                  sizes={posterSizes}
                  eager={index === 0 && position < EAGER_CARDS}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

export function PersonSkeleton() {
  const bone = "animate-skeleton rounded-frame bg-surface";
  return (
    <div role="status" aria-label="Страница загружается">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:gap-8">
        <div className="aspect-2/3 w-36 animate-skeleton rounded-poster bg-surface sm:w-50" />
        <div>
          <div className={`${bone} h-8 w-64 max-w-full`} />
          <div className={`${bone} mt-4 h-4 w-40`} />
        </div>
      </div>
      <div className={`${bone} mt-16 mb-5 h-6 w-32`} />
      <div className={gridLook}>
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="aspect-2/3 animate-skeleton rounded-poster bg-surface" />
        ))}
      </div>
    </div>
  );
}
