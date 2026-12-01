import type { UiNode, UiValue } from './types';

export const record = (v: unknown): Record<string, unknown> =>
  v !== null && typeof v === 'object' && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};

export const array = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

export const str = (v: unknown, fallback = ''): string =>
  typeof v === 'string'
    ? v
    : typeof v === 'number' || typeof v === 'boolean'
      ? String(v)
      : fallback;

export const num = (v: unknown, fallback = 0): number =>
  typeof v === 'number' && Number.isFinite(v)
    ? v
    : typeof v === 'string' && v.trim() && Number.isFinite(Number(v))
      ? Number(v)
      : fallback;

export const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));

export const flag = (v: unknown) => v === true;

export const label = (v: unknown, fallback = '') => {
  const o = record(v);
  return str(o.label ?? o.title ?? o.name ?? o.text ?? o.value ?? v, fallback);
};

export type OptionValue = string | number | boolean;

export type NormalizedOption = {
  label: string;
  value: OptionValue;
  key: string;
  description: string;
  disabled: boolean;
  raw: Record<string, unknown>;
};

export function isOptionValue(v: unknown): v is OptionValue {
  return (
    typeof v === 'string' ||
    (typeof v === 'number' && Number.isFinite(v)) ||
    typeof v === 'boolean'
  );
}

export function optionKey(v: unknown): string {
  return `${typeof v}:${String(v)}`;
}

export function valueEqual(a: unknown, b: unknown): boolean {
  return Object.is(a, b);
}

export function valueOf(v: unknown): UiValue {
  if (
    v === null ||
    typeof v === 'string' ||
    (typeof v === 'number' && Number.isFinite(v)) ||
    typeof v === 'boolean'
  ) {
    return v;
  }
  if (Array.isArray(v) && v.every(isOptionValue)) {
    return v;
  }
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    return v as Record<string, unknown>;
  }
  return null;
}

export function options(v: unknown): NormalizedOption[] {
  return array(v).map((item, i) => {
    const o = record(item);
    const rawVal =
      o.value !== undefined
        ? o.value
        : o.id !== undefined
          ? o.id
          : isOptionValue(item)
            ? item
            : `option-${i}`;
    const value: OptionValue = isOptionValue(rawVal)
      ? rawVal
      : str(rawVal, `option-${i}`);
    return {
      label: label(item, `Lựa chọn ${i + 1}`),
      value,
      key: optionKey(value),
      description: str(o.description ?? o.subtitle),
      disabled: flag(o.disabled),
      raw: o,
    };
  });
}

export const urlOf = (v: unknown) => {
  const s = str(v).trim();
  return /^https?:\/\/[^\s]+$/i.test(s) ? s : undefined;
};

export function format(
  v: unknown,
  formatType?: unknown,
  currency?: unknown,
): string {
  if (v == null) return '—';
  if (typeof v === 'number') {
    try {
      if (formatType === 'currency') {
        return new Intl.NumberFormat('vi-VN', {
          style: 'currency',
          currency: str(currency, 'VND'),
        }).format(v);
      }
      if (formatType === 'percent') {
        return new Intl.NumberFormat('vi-VN', {
          style: 'percent',
          maximumFractionDigits: 2,
        }).format(v);
      }
      if (formatType === 'number') {
        return new Intl.NumberFormat('vi-VN').format(v);
      }
    } catch {
      /* giữ dữ liệu gốc */
    }
  }
  if (Array.isArray(v)) return v.map((x) => format(x)).join(', ');
  if (typeof v === 'object') return label(v, '—');
  return str(v);
}

export function descendants(node: UiNode): UiNode[] {
  return (node.children ?? []).flatMap((c) => [c, ...descendants(c)]);
}

export const fieldTypes = new Set([
  'text_input',
  'textarea',
  'number_input',
  'phone_input',
  'email_input',
  'date_picker',
  'time_picker',
  'date_range_picker',
  'file_upload',
  'image_upload',
  'radio_group',
  'checkbox_group',
  'dropdown',
  'multi_select',
  'segmented_control',
  'toggle_switch',
  'slider',
  'range_slider',
  'selectable_card_group',
  'rating',
  'search_input',
]);

export function initialValue(node: UiNode): UiValue {
  const p = node.props;
  if (
    p.value !== undefined ||
    p.defaultValue !== undefined ||
    p.selectedValue !== undefined
  ) {
    return valueOf(
      p.value !== undefined
        ? p.value
        : p.defaultValue !== undefined
          ? p.defaultValue
          : p.selectedValue,
    );
  }
  if (
    ['checkbox_group', 'multi_select'].includes(node.type) ||
    (node.type === 'selectable_card_group' && p.multiple === true)
  ) {
    return [];
  }
  if (node.type === 'toggle_switch') return false;
  if (node.type === 'slider') return num(p.min);
  if (node.type === 'range_slider')
    return { min: num(p.min), max: num(p.max, 100) };
  return null;
}

export function validDate(s: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export function validate(node: UiNode, value: UiValue): string | undefined {
  const p = node.props;
  if (p.disabled === true) return;

  const empty =
    value == null ||
    value === '' ||
    (Array.isArray(value) && !value.length) ||
    (node.type === 'date_range_picker' &&
      (!record(value).start || !record(value).end));

  if (empty) {
    return p.required === true ? 'Vui lòng nhập hoặc chọn giá trị.' : undefined;
  }

  if (Array.isArray(value)) {
    if (p.minSelections != null && value.length < num(p.minSelections)) {
      return `Vui lòng chọn ít nhất ${num(p.minSelections)} mục.`;
    }
    if (p.maxSelections != null && value.length > num(p.maxSelections)) {
      return `Chỉ được chọn tối đa ${num(p.maxSelections)} mục.`;
    }
  }

  if (
    node.type === 'email_input' &&
    typeof value === 'string' &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
  ) {
    return 'Email không hợp lệ.';
  }

  if (
    node.type === 'phone_input' &&
    typeof value === 'string' &&
    value.replace(/[\s+().-]/g, '').length < 7
  ) {
    return 'Số điện thoại không hợp lệ.';
  }

  if (node.type === 'number_input') {
    const n = num(value, NaN);
    if (!Number.isFinite(n)) return 'Vui lòng nhập số hợp lệ.';
    if (
      (p.min != null && n < num(p.min)) ||
      (p.max != null && n > num(p.max))
    ) {
      return 'Giá trị ngoài phạm vi cho phép.';
    }
  }

  if (typeof value === 'string') {
    if (p.minLength != null && value.length < num(p.minLength)) {
      return 'Nội dung quá ngắn.';
    }
    if (p.maxLength != null && value.length > num(p.maxLength)) {
      return 'Nội dung quá dài.';
    }
    if (node.type === 'date_picker') {
      if (!validDate(value)) return 'Ngày không hợp lệ (YYYY-MM-DD).';
      if (typeof p.min === 'string' && validDate(p.min) && value < p.min) {
        return `Ngày phải từ ${p.min} trở đi.`;
      }
      if (typeof p.max === 'string' && validDate(p.max) && value > p.max) {
        return `Ngày không được vượt quá ${p.max}.`;
      }
    }
    if (node.type === 'time_picker') {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
        return 'Giờ không hợp lệ (HH:mm).';
      }
      if (typeof p.min === 'string' && value < p.min) {
        return `Giờ phải từ ${p.min} trở đi.`;
      }
      if (typeof p.max === 'string' && value > p.max) {
        return `Giờ không được vượt quá ${p.max}.`;
      }
    }
  }

  if (node.type === 'date_range_picker') {
    const { start, end } = record(value);
    const s = str(start);
    const e = str(end);
    if (!validDate(s) || !validDate(e) || s > e) {
      return 'Khoảng ngày không hợp lệ.';
    }
    if (typeof p.min === 'string' && validDate(p.min) && s < p.min) {
      return `Ngày bắt đầu phải từ ${p.min} trở đi.`;
    }
    if (typeof p.max === 'string' && validDate(p.max) && e > p.max) {
      return `Ngày kết thúc không được vượt quá ${p.max}.`;
    }
  }

  return undefined;
}
