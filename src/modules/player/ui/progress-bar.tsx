/** Сколько просмотрено, от 0 до 100. Ноль не показываем. */
export function ProgressBar({ value, className = "" }: { value: number; className?: string }) {
  if (value === 0) return null;
  return (
    <span className={`block h-1 overflow-hidden rounded-full bg-white/28 ${className}`}>
      <span className="block h-full rounded-full bg-accent" style={{ width: `${value}%` }} />
      <span className="sr-only">{value === 100 ? "Просмотрено" : `Просмотрено ${value}%`}</span>
    </span>
  );
}
