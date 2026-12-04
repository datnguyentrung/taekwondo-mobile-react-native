import { normalizeVietnameseSearch } from '@/shared/utils/string';
import type {
  ClassScheduleCreateRequest,
  ClassScheduleResponse,
} from '../api/class-schedule.dto';
import {
  ScheduleLocationLabel,
  WeekdayLabel,
  type ScheduleLocation,
  type ScheduleStatus,
  type Weekday,
} from '../constants/class-schedule.constants';

export const ORDERED_WEEKDAYS: readonly Weekday[] = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
] as const;

const WEEKDAY_SORT_ORDER: Record<Weekday, number> = {
  MONDAY: 1,
  TUESDAY: 2,
  WEDNESDAY: 3,
  THURSDAY: 4,
  FRIDAY: 5,
  SATURDAY: 6,
  SUNDAY: 7,
};

const WEEKDAY_SHORT_CODE: Record<Weekday, string> = {
  MONDAY: 'T2',
  TUESDAY: 'T3',
  WEDNESDAY: 'T4',
  THURSDAY: 'T5',
  FRIDAY: 'T6',
  SATURDAY: 'T7',
  SUNDAY: 'CN',
};

const WEEKDAY_SEARCH_ALIASES: Record<Weekday, readonly string[]> = {
  MONDAY: ['t2', 'thu 2', 'thu hai', 'monday'],
  TUESDAY: ['t3', 'thu 3', 'thu ba', 'tuesday'],
  WEDNESDAY: ['t4', 'thu 4', 'thu tu', 'wednesday'],
  THURSDAY: ['t5', 'thu 5', 'thu nam', 'thursday'],
  FRIDAY: ['t6', 'thu 6', 'thu sau', 'friday'],
  SATURDAY: ['t7', 'thu 7', 'thu bay', 'saturday'],
  SUNDAY: ['cn', 'chu nhat', 'sunday'],
};

const TIME_HH_MM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export interface BranchClassScheduleFormValues {
  branchId: number;
  weekday: Weekday;
  location?: ScheduleLocation;
  status: ScheduleStatus;
  startTime: string;
  endTime: string;
}

/**
 * Formats HH:mm:ss or HH:mm into HH:mm for display and editing.
 */
export function formatScheduleTime(time?: string | null): string {
  if (!time) return '';
  const trimmed = time.trim();
  if (trimmed.length < 5) return '';
  const hhmm = trimmed.slice(0, 5);
  return TIME_HH_MM_REGEX.test(hhmm) ? hhmm : '';
}

/**
 * Maps a weekday enum to a compact badge code (T2..T7, CN) or '--' when invalid.
 */
export function getWeekdayShortCode(weekday?: Weekday | string | null): string {
  if (!weekday) return '--';
  return WEEKDAY_SHORT_CODE[weekday as Weekday] ?? '--';
}

/**
 * Computes duration in minutes between startTime and endTime, or null when invalid/non-positive.
 */
export function getScheduleDurationMinutes(
  startTime?: string | null,
  endTime?: string | null,
): number | null {
  const start = formatScheduleTime(startTime);
  const end = formatScheduleTime(endTime);
  if (!start || !end) return null;

  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  const diff = eh * 60 + em - (sh * 60 + sm);
  return diff > 0 ? diff : null;
}

/**
 * Formats positive duration minutes into Vietnamese label (e.g., "60 phút", "2 giờ", "2 giờ 30 phút").
 */
export function formatScheduleDuration(diffMinutes: number): string {
  if (diffMinutes >= 120) {
    const hours = Math.floor(diffMinutes / 60);
    const mins = diffMinutes % 60;
    return mins === 0
      ? `Thời lượng: ${hours} giờ`
      : `Thời lượng: ${hours} giờ ${mins} phút`;
  }
  return `Thời lượng: ${diffMinutes} phút`;
}

/**
 * Sorts schedules by active status first, then Monday->Sunday, then startTime ascending.
 */
export function sortBranchClassSchedules(
  schedules: readonly ClassScheduleResponse[],
): ClassScheduleResponse[] {
  return [...schedules].sort((a, b) => {
    if (a.status !== b.status) {
      return a.status === 'ACTIVE' ? -1 : 1;
    }
    const dayDiff =
      (WEEKDAY_SORT_ORDER[a.weekday] ?? 99) - (WEEKDAY_SORT_ORDER[b.weekday] ?? 99);
    if (dayDiff !== 0) {
      return dayDiff;
    }
    return formatScheduleTime(a.startTime).localeCompare(formatScheduleTime(b.startTime));
  });
}

/**
 * Filters branch class schedules using accent-insensitive Vietnamese matching
 * across weekday aliases (t4, thứ 4, thứ tư), time range, location, and branch name.
 */
export function filterBranchClassSchedules(
  schedules: readonly ClassScheduleResponse[],
  search: string,
): ClassScheduleResponse[] {
  const sorted = sortBranchClassSchedules(schedules);
  const query = normalizeVietnameseSearch(search);
  if (!query) {
    return sorted;
  }

  return sorted.filter((item) => {
    const aliases = WEEKDAY_SEARCH_ALIASES[item.weekday] ?? [];
    const weekdayLabel = normalizeVietnameseSearch(
      WeekdayLabel[item.weekday] ?? String(item.weekday ?? ''),
    );
    const timeRange = normalizeVietnameseSearch(
      `${formatScheduleTime(item.startTime)} - ${formatScheduleTime(item.endTime)}`,
    );
    const location = normalizeVietnameseSearch(
      item.location ? ScheduleLocationLabel[item.location] : '',
    );
    const branchName = normalizeVietnameseSearch(item.branch?.name ?? '');

    return (
      aliases.some((alias) => alias.includes(query)) ||
      weekdayLabel.includes(query) ||
      timeRange.includes(query) ||
      location.includes(query) ||
      branchName.includes(query)
    );
  });
}

/**
 * Validates class schedule form inputs and builds the create/update request payload.
 */
export function validateClassScheduleForm(values: BranchClassScheduleFormValues):
  | { valid: true; request: ClassScheduleCreateRequest }
  | { valid: false; error: string } {
  const startTime = formatScheduleTime(values.startTime);
  const endTime = formatScheduleTime(values.endTime);

  if (!TIME_HH_MM_REGEX.test(startTime)) {
    return { valid: false, error: 'Giờ bắt đầu phải theo định dạng HH:mm (VD: 17:30).' };
  }
  if (!TIME_HH_MM_REGEX.test(endTime)) {
    return { valid: false, error: 'Giờ kết thúc phải theo định dạng HH:mm (VD: 19:00).' };
  }
  if (startTime >= endTime) {
    return { valid: false, error: 'Giờ kết thúc phải sau giờ bắt đầu.' };
  }

  return {
    valid: true,
    request: {
      branchId: values.branchId,
      weekday: values.weekday,
      location: values.location,
      status: values.status,
      startTime,
      endTime,
    },
  };
}
