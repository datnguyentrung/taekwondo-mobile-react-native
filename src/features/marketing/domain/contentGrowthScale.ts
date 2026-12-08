export function isValidViewCount(value: number | null): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

/** Zero-based scale with 10% headroom and roughly four whole-count intervals. */
export function contentGrowthScale(values: readonly (number | null)[]) {
  const max = values.reduce<number>((result, value) =>
    isValidViewCount(value) ? Math.max(result, value) : result, 0);
  if (max === 0) return { max: 4, step: 1, ticks: [0, 1, 2, 3, 4] };

  const target = max * 1.1;
  const rawStep = Math.max(1, target / 4);
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const step = [1, 2, 2.5, 5, 10]
    .map(multiplier => multiplier * magnitude)
    .find(candidate => candidate >= rawStep && Number.isInteger(candidate))!;
  const intervals = Math.ceil(target / step);
  return {
    max: intervals * step,
    step,
    ticks: Array.from({ length: intervals + 1 }, (_, index) => index * step),
  };
}

export function formatViewTick(value: number): string {
  return value.toLocaleString('vi-VN', { maximumFractionDigits: 0 });
}
