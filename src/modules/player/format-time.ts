/** «42:10», «1:16:04» */
export function formatTime(seconds: number): string {
  const total = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const hours = Math.floor(total / 3600);
  const two = (n: number) => String(n).padStart(2, "0");
  const minutes = Math.floor(total / 60) % 60;
  return `${hours ? `${hours}:${two(minutes)}` : minutes}:${two(total % 60)}`;
}

const unit = (n: number, name: "hour" | "minute" | "second") =>
  n.toLocaleString("ru", { style: "unit", unit: name, unitDisplay: "long" }).replaceAll("\u00a0", " ");

/** «1 минута 5 секунд» для программ чтения с экрана. */
export function spokenTime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds || 0));
  const parts = [
    [Math.floor(total / 3600), "hour"],
    [Math.floor(total / 60) % 60, "minute"],
    [total % 60, "second"],
  ] as const;
  return parts.filter(([n]) => n > 0).map(([n, name]) => unit(n, name)).join(" ") || unit(0, "second");
}
