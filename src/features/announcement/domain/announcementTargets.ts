import type {
  AnnouncementTargetOption,
  AnnouncementTargetRef,
  AnnouncementTargetType,
} from "../api/announcement.dto";
import type { AnnouncementSelectedTarget } from "./announcement.types";

export const TARGET_TYPE_LABELS: Readonly<Record<AnnouncementTargetType, string>> =
  {
    TENANT: "Toàn trung tâm",
    BRANCH: "Cơ sở",
    COURSE: "Khóa học",
    COURSE_SCHEDULE: "Lớp học",
    CLASS_SCHEDULE: "Ca học",
    CLASS_SESSION: "Buổi tập",
    TRAINING_PLAN: "Gói học",
    PERSON: "Học viên",
    USER: "Nhân sự",
    ROLE: "Nhóm vai trò",
  };

/** Display order of the scope chips (mockup order first). */
export const TARGET_TYPE_ORDER: readonly AnnouncementTargetType[] = [
  "TENANT",
  "BRANCH",
  "COURSE",
  "COURSE_SCHEDULE",
  "CLASS_SCHEDULE",
  "CLASS_SESSION",
  "TRAINING_PLAN",
  "PERSON",
  "USER",
  "ROLE",
];

/** Backend requires a keyword before it lists these (privacy). */
const KEYWORD_REQUIRED_TYPES: ReadonlySet<AnnouncementTargetType> = new Set([
  "PERSON",
  "USER",
]);

export function targetTypeNeedsKeyword(type: AnnouncementTargetType): boolean {
  return KEYWORD_REQUIRED_TYPES.has(type);
}

/** Backend `disabledReason` code -> user text (shown dimmed, not selectable). */
export function disabledReasonLabel(reason: string | null | undefined): string {
  if (reason === "OUT_OF_ASSIGNMENT_SCOPE") {
    return "Ngoài phạm vi bạn được phân công";
  }
  return reason && reason.trim() ? reason : "Không thể chọn mục này";
}

export function targetKey(target: {
  type: AnnouncementTargetType;
  id?: string | null;
}): string {
  return `${target.type}:${target.id ?? ""}`;
}

export function sortTargetTypes(
  types: readonly AnnouncementTargetType[],
): AnnouncementTargetType[] {
  return TARGET_TYPE_ORDER.filter((type) => types.includes(type));
}

export function toTargetRef(
  target: Pick<AnnouncementSelectedTarget, "type" | "id">,
): AnnouncementTargetRef {
  return target.type === "TENANT"
    ? { type: "TENANT" }
    : { type: target.type, id: target.id };
}

export function toTargetRefs(
  targets: readonly AnnouncementSelectedTarget[],
): AnnouncementTargetRef[] {
  return targets.map(toTargetRef);
}

export type ToggleTargetResult = {
  targets: AnnouncementSelectedTarget[];
  /** Set when the toggle was refused. */
  rejected?: "LIMIT_EXCEEDED";
};

/**
 * Selection rules:
 *  - TENANT is exclusive: selecting it replaces everything; selecting anything
 *    else drops it.
 *  - All other selections are single-type: picking a different type starts a
 *    fresh selection.
 *  - Never exceeds `maxTargets`.
 */
export function toggleTarget(
  current: readonly AnnouncementSelectedTarget[],
  candidate: AnnouncementSelectedTarget,
  maxTargets: number,
): ToggleTargetResult {
  const key = targetKey(candidate);
  const existing = current.some((item) => targetKey(item) === key);
  if (existing) {
    return { targets: current.filter((item) => targetKey(item) !== key) };
  }
  if (candidate.type === "TENANT") {
    return { targets: [candidate] };
  }
  const sameType = current.filter((item) => item.type === candidate.type);
  if (sameType.length >= maxTargets) {
    return { targets: [...current], rejected: "LIMIT_EXCEEDED" };
  }
  return { targets: [...sameType, candidate] };
}

export function hasTenantTarget(
  targets: readonly AnnouncementSelectedTarget[],
): boolean {
  return targets.some((target) => target.type === "TENANT");
}

/** Chips shown to the user: capability list narrowed by the host context. */
export function resolveSelectableTargetTypes(
  capabilityTypes: readonly AnnouncementTargetType[],
  contextAllowed?: readonly AnnouncementTargetType[],
): AnnouncementTargetType[] {
  const base = sortTargetTypes(capabilityTypes);
  if (!contextAllowed || contextAllowed.length === 0) return base;
  return base.filter((type) => contextAllowed.includes(type));
}

export function describeTargetOption(
  option: AnnouncementTargetOption,
): string | null {
  const parts: string[] = [];
  if (option.type === "CLASS_SESSION") {
    if (option.sessionDate) parts.push(formatIsoDate(option.sessionDate));
    if (option.startTime && option.endTime) {
      parts.push(`${option.startTime}-${option.endTime}`);
    }
    if (option.courseName) parts.push(option.courseName);
  } else if (option.type === "COURSE_SCHEDULE" || option.type === "CLASS_SCHEDULE") {
    if (option.weekday) parts.push(weekdayLabel(option.weekday));
    if (option.startTime && option.endTime) {
      parts.push(`${option.startTime}-${option.endTime}`);
    }
    if (option.branchName) parts.push(option.branchName);
  } else if (option.type === "BRANCH") {
    if (option.branchAddress) parts.push(option.branchAddress);
  } else if (option.type === "PERSON") {
    if (option.studentCode) parts.push(option.studentCode);
  } else if (option.type === "COURSE") {
    if (option.branchName) parts.push(option.branchName);
  }
  return parts.length > 0 ? parts.join(" · ") : null;
}

export function optionToSelectedTarget(
  option: AnnouncementTargetOption,
): AnnouncementSelectedTarget {
  return {
    type: option.type,
    id: option.type === "TENANT" ? null : (option.id ?? null),
    displayName: option.displayName,
    subtitle: describeTargetOption(option),
    meta: {
      courseName: option.courseName ?? null,
      branchName: option.branchName ?? null,
      branchAddress: option.branchAddress ?? null,
      sessionDate: option.sessionDate ?? null,
      startTime: option.startTime ?? null,
      endTime: option.endTime ?? null,
    },
  };
}

const WEEKDAY_LABELS: Record<string, string> = {
  MONDAY: "Thứ 2",
  TUESDAY: "Thứ 3",
  WEDNESDAY: "Thứ 4",
  THURSDAY: "Thứ 5",
  FRIDAY: "Thứ 6",
  SATURDAY: "Thứ 7",
  SUNDAY: "Chủ nhật",
};

export function weekdayLabel(weekday: string): string {
  return WEEKDAY_LABELS[weekday.toUpperCase()] ?? weekday;
}

/** yyyy-MM-dd -> dd/MM/yyyy (string based, no timezone math). */
export function formatIsoDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : value;
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Default CLASS_SESSION picker window: today -7d .. today +30d. */
export function defaultSessionDateRange(now: Date = new Date()): {
  fromDate: string;
  toDate: string;
} {
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
  const to = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 30);
  return { fromDate: toIsoDate(from), toDate: toIsoDate(to) };
}
