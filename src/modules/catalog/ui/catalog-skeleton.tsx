import { gridLook } from "@/ui/poster-grid";

const bone = "animate-skeleton rounded-frame bg-surface";

export function GridSkeleton() {
  return (
    <div role="status" aria-label="Каталог загружается" className="pt-8">
      <div className={`${bone} mb-5 h-5 w-32`} />
      <div className={gridLook}>
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i}>
            <div className="aspect-2/3 animate-skeleton rounded-poster bg-surface" />
            <div className={`${bone} mt-3 h-4`} />
            <div className={`${bone} mt-2 h-3.5 w-2/5`} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function CatalogSkeleton() {
  return (
    <>
      <div className="mt-5 flex flex-wrap gap-3" aria-hidden>
        <div className="h-12 w-full animate-skeleton rounded-full bg-surface md:w-96" />
        <div className="h-12 w-full animate-skeleton rounded-full bg-surface md:w-72" />
        <div className="h-12 w-36 animate-skeleton rounded-full bg-surface" />
        <div className="h-12 animate-skeleton rounded-full bg-surface max-md:flex-1 md:w-44" />
      </div>
      <GridSkeleton />
    </>
  );
}
