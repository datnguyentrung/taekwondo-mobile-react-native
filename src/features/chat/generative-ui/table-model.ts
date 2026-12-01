import { array, clamp, format, num, record, str } from './utils';

export function normalizeColumns(columns: unknown, rows: unknown) {
  const data = array(rows);
  const raw = array(columns);
  const cols = raw.length
    ? raw
    : Array.isArray(data[0])
      ? (data[0] as unknown[]).map((_, i) => ({
          key: String(i),
          label: `Cột ${i + 1}`,
        }))
      : Object.keys(record(data[0]));

  return cols
    .map((v, i) => {
      const c = record(v);
      const key = str(c.key ?? c.accessor ?? c.id ?? v, String(i));
      const title = str(c.label ?? c.title ?? c.header ?? v, key);
      const samples = data
        .slice(0, 40)
        .map((row) =>
          format(
            Array.isArray(row) ? row[i] : record(row)[key],
            c.format,
            c.currency,
          ),
        );
      const lengths = Math.max(title.length, ...samples.map((s) => s.length));
      const rawSamples = data
        .slice(0, 40)
        .map((row) => (Array.isArray(row) ? row[i] : record(row)[key]))
        .filter((val) => val != null);
      const numeric =
        rawSamples.length > 0 &&
        rawSamples.every((val) => typeof val === 'number');
      const min = clamp(num(c.minWidth, 92), 64, 600);
      const max = clamp(num(c.maxWidth, 240), min, 800);
      const width = clamp(
        num(c.width, Math.max(min, lengths * 7.8 + 24)),
        min,
        max,
      );

      // Tôn trọng align tường minh từ payload trước khi tự động căn phải cho số liệu.
      const explicitAlign =
        c.align === 'center'
          ? ('center' as const)
          : c.align === 'right' || c.align === 'end'
            ? ('right' as const)
            : c.align === 'left' || c.align === 'start'
              ? ('left' as const)
              : undefined;

      const align =
        explicitAlign ??
        (numeric || ['currency', 'number', 'percent'].includes(str(c.format))
          ? ('right' as const)
          : ('left' as const));

      return {
        key,
        title,
        width,
        maxWidth: max,
        format: c.format,
        currency: c.currency,
        hidden: c.hidden === true,
        align,
        index: i,
        nowrap:
          c.wrap === false ||
          numeric ||
          ['currency', 'number', 'percent'].includes(str(c.format)),
      };
    })
    .filter((c) => !c.hidden);
}

export function getCell(
  row: unknown,
  column: {
    key: string;
    index: number;
  },
): unknown {
  return Array.isArray(row) ? row[column.index] : record(row)[column.key];
}
