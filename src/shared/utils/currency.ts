export function formatVnd(amount?: number | null): string {
  if (amount === undefined || amount === null || Number.isNaN(amount)) {
    return '0đ';
  }
  return `${new Intl.NumberFormat('vi-VN').format(amount)}đ`;
}

export function formatNumberWithCommas(value: string | number | undefined | null): string {
  if (value === undefined || value === null || value === '') return '';
  const digits = String(value).replace(/\D/g, '');
  if (!digits) return '';
  const normalized = digits.replace(/^0+(?=\d)/, '');
  return normalized.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function parseRawNumber(value: string | undefined | null): number {
  if (!value) return 0;
  const digits = value.replace(/\D/g, '');
  return digits ? Number(digits) : 0;
}

export const DEFAULT_AMOUNT_SUGGESTION_PRESETS = [500_000, 1_000_000, 2_000_000] as const;

export type AmountSuggestionOptions = {
  presets?: readonly number[];
  min?: number;
  max?: number;
  limit?: number;
};

/**
 * Generates VND amount suggestions: returns default presets when empty/zero,
 * or powers-of-10 multiples of the entered amount within [min, max].
 */
export function getAmountSuggestions(
  amount: number,
  options: AmountSuggestionOptions = {},
): number[] {
  const {
    presets = DEFAULT_AMOUNT_SUGGESTION_PRESETS,
    min = 10_000,
    max = 100_000_000,
    limit = 3,
  } = options;

  if (!Number.isFinite(amount) || amount <= 0) {
    return presets.filter((value) => value >= min && value <= max).slice(0, limit);
  }

  const base = Math.floor(amount);
  const results: number[] = [];
  let multiplier = 10;

  while (results.length < limit) {
    const candidate = base * multiplier;
    if (candidate > max) break;
    if (candidate >= min && candidate !== base) {
      results.push(candidate);
    }
    multiplier *= 10;
  }

  return results;
}

const VI_DIGITS = [
  'không',
  'một',
  'hai',
  'ba',
  'bốn',
  'năm',
  'sáu',
  'bảy',
  'tám',
  'chín',
] as const;

const VI_SCALE_UNITS = ['', 'nghìn', 'triệu', 'tỷ'] as const;

function readVietnameseThreeDigits(num: number, readZeroHundred: boolean): string {
  const hundreds = Math.floor(num / 100);
  const tens = Math.floor((num % 100) / 10);
  const units = num % 10;
  const parts: string[] = [];

  if (hundreds > 0 || readZeroHundred) {
    parts.push(`${VI_DIGITS[hundreds]} trăm`);
  }

  if (tens > 1) {
    parts.push(`${VI_DIGITS[tens]} mươi`);
    if (units === 1) {
      parts.push('mốt');
    } else if (units === 4) {
      parts.push('tư');
    } else if (units === 5) {
      parts.push('lăm');
    } else if (units > 0) {
      parts.push(VI_DIGITS[units]);
    }
  } else if (tens === 1) {
    parts.push('mười');
    if (units === 5) {
      parts.push('lăm');
    } else if (units > 0) {
      parts.push(VI_DIGITS[units]);
    }
  } else if (units > 0) {
    if (hundreds > 0 || readZeroHundred) {
      parts.push('lẻ');
    }
    parts.push(VI_DIGITS[units]);
  }

  return parts.join(' ');
}

/**
 * Converts a non-negative integer VND amount into Vietnamese words,
 * e.g. 3000 -> "Ba nghìn Việt Nam Đồng".
 */
export function formatVndInWords(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) {
    return '';
  }

  const integer = Math.floor(amount);
  const groups: number[] = [];
  let remaining = integer;

  while (remaining > 0) {
    groups.push(remaining % 1000);
    remaining = Math.floor(remaining / 1000);
  }

  const parts: string[] = [];
  for (let i = groups.length - 1; i >= 0; i -= 1) {
    const groupValue = groups[i];
    if (groupValue === 0) continue;
    const hasHigherNonZeroGroup = i < groups.length - 1;
    const groupText = readVietnameseThreeDigits(groupValue, hasHigherNonZeroGroup);
    const scaleUnit = VI_SCALE_UNITS[i % 3 === 0 && i > 0 ? 3 : i % 3];
    parts.push(scaleUnit ? `${groupText} ${scaleUnit}` : groupText);
  }

  const sentence = parts.join(' ').trim();
  if (!sentence) return '';
  return `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)} Việt Nam Đồng`;
}
