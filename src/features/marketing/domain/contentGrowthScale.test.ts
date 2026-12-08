import { contentGrowthScale, formatViewTick } from './contentGrowthScale';

it.each([
  [[0, 3, 11], [0, 5, 10, 15]],
  [[0, 30, 110], [0, 50, 100, 150]],
  [[0, 300, 1100], [0, 500, 1000, 1500]],
  [[0, 0], [0, 1, 2, 3, 4]],
  [[], [0, 1, 2, 3, 4]],
  [[11], [0, 5, 10, 15]],
  [[0, 30000], [0, 10000, 20000, 30000, 40000]],
])('scales %j to %j', (values, ticks) => {
  expect(contentGrowthScale(values).ticks).toEqual(ticks);
});

it('ignores missing, negative and non-finite values', () => {
  expect(contentGrowthScale([null, -1, NaN, Infinity, -Infinity, 11]))
    .toEqual(contentGrowthScale([11]));
});

it('keeps whole-count, increasing ticks and headroom across step boundaries', () => {
  for (const max of [1, 2, 8, 9, 10, 11, 18, 19, 90, 91, 999, 20000, 987654321]) {
    const scale = contentGrowthScale([0, max]);
    expect(scale.max).toBeGreaterThan(max);
    expect(scale.ticks[0]).toBe(0);
    expect(scale.ticks.at(-1)).toBe(scale.max);
    scale.ticks.forEach((tick, i) => {
      expect(Number.isInteger(tick)).toBe(true);
      if (i) expect(tick - scale.ticks[i - 1]).toBe(scale.step);
    });
  }
});

it('formats counts in Vietnamese without abbreviated units', () => {
  expect([0, 5, 500, 1000, 1500, 1000000].map(formatViewTick))
    .toEqual(['0', '5', '500', '1.000', '1.500', '1.000.000']);
});
