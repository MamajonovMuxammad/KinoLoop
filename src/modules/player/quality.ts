/** Больше без просьбы не берём: разница почти не видна, а трафика вчетверо больше. */
const MAX_HEIGHT = 1080;

/** Какую высоту кадра включить. wanted: выбор человека, screen: высота экрана в точках. */
export function pickHeight(heights: number[], wanted: number | null, screen: number): number | null {
  if (heights.length === 0) return null;
  const sorted = heights.toSorted((a, b) => a - b);
  if (wanted) return sorted.reduce((best, height) => (Math.abs(height - wanted) < Math.abs(best - wanted) ? height : best));
  const usual = sorted.filter((height) => height <= MAX_HEIGHT);
  return usual.find((height) => height >= screen) ?? usual.at(-1) ?? sorted[0];
}
