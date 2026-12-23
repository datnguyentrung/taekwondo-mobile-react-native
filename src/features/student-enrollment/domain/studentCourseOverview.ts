import type { StudentCourseOverviewPackage } from "../api/student-enrollment.dto";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function parseIsoDateUTC(isoDate?: string | null): number | null {
  if (!isoDate) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const timestamp = Date.UTC(year, month - 1, day);
  return Number.isNaN(timestamp) ? null : timestamp;
}

export function formatIsoDateToDMY(isoDate?: string | null): string {
  if (!isoDate) return "—";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function getRemainingDays(asOfDate?: string | null, endDate?: string | null): number | null {
  const startMs = parseIsoDateUTC(asOfDate);
  const endMs = parseIsoDateUTC(endDate);
  if (startMs === null || endMs === null) return null;
  return Math.round((endMs - startMs) / MS_PER_DAY);
}

export function getRemainingDaysLabel(asOfDate?: string | null, endDate?: string | null): string {
  const days = getRemainingDays(asOfDate, endDate);
  if (days === null) return "";
  if (days < 0) return "Đã hết hạn";
  if (days === 0) return "Hết hạn hôm nay";
  return `Còn ${days} ngày`;
}

export function getPackageProgress(
  startDate?: string | null,
  endDate?: string | null,
  asOfDate?: string | null,
): number {
  const startMs = parseIsoDateUTC(startDate);
  const endMs = parseIsoDateUTC(endDate);
  const nowMs = parseIsoDateUTC(asOfDate);
  if (startMs === null || endMs === null || nowMs === null) return 0;
  const total = endMs - startMs;
  if (total <= 0) return nowMs >= endMs ? 1 : 0;
  const elapsed = nowMs - startMs;
  return Math.max(0, Math.min(1, elapsed / total));
}

export function getEarliestJoinDate(packages: StudentCourseOverviewPackage[]): string | null {
  let earliest: string | null = null;
  for (const pkg of packages) {
    if (!pkg.startDate) continue;
    if (!earliest || pkg.startDate < earliest) {
      earliest = pkg.startDate;
    }
  }
  return earliest;
}

export function getPrimaryBranchName(packages: StudentCourseOverviewPackage[]): string | null {
  for (const pkg of packages) {
    for (const schedule of pkg.schedules) {
      if (schedule.branchName?.trim()) {
        return schedule.branchName.trim();
      }
    }
  }
  return null;
}

export function formatAttendanceRate(rate: number): string {
  if (!Number.isFinite(rate)) return "0%";
  const rounded = Math.round(rate * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`;
}

export function shiftYearMonth(yearMonth: string, deltaMonths: number): string {
  const match = /^(\d{4})-(\d{2})$/.exec(yearMonth.trim());
  if (!match) return yearMonth;
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1 + deltaMonths;
  const target = new Date(Date.UTC(year, monthIndex, 1));
  const y = target.getUTCFullYear();
  const m = String(target.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function formatYearMonthLabel(yearMonth?: string | null): string {
  if (!yearMonth) return "";
  const match = /^(\d{4})-(\d{2})$/.exec(yearMonth.trim());
  if (!match) return yearMonth;
  return `Tháng ${match[2]}/${match[1]}`;
}

export function getYearMonthRange(yearMonth?: string | null): { from?: string; to?: string } {
  if (!yearMonth) return {};
  const match = /^(\d{4})-(\d{2})$/.exec(yearMonth.trim());
  if (!match) return {};
  const year = Number(match[1]);
  const month = Number(match[2]);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const mm = String(month).padStart(2, "0");
  return {
    from: `${year}-${mm}-01`,
    to: `${year}-${mm}-${String(lastDay).padStart(2, "0")}`,
  };
}

export function formatGenderLabel(gender?: boolean | null): string | null {
  if (gender === true) return "Nam";
  if (gender === false) return "Nữ";
  return null;
}

export function formatScheduleSessionType(sessionType?: string | null): string | null {
  if (!sessionType) return null;
  switch (sessionType.toUpperCase()) {
    case "STANDARD":
      return "Chính khóa";
    case "REQUIRED":
      return "Bắt buộc";
    case "MAKEUP":
      return "Học bù";
    case "TRIAL":
      return "Học thử";
    default:
      return sessionType;
  }
}

export function formatPackageMeta(pkg: StudentCourseOverviewPackage): string | null {
  const parts: string[] = [];
  if (pkg.includedSessionCount && pkg.includedSessionCount > 0) {
    parts.push(`${pkg.includedSessionCount} buổi`);
  }
  if (pkg.standardSessionsPerWeek && pkg.standardSessionsPerWeek > 0) {
    parts.push(`${pkg.standardSessionsPerWeek} buổi/tuần`);
  }
  if (pkg.requiredSessionsPerWeek && pkg.requiredSessionsPerWeek > 0) {
    parts.push(`${pkg.requiredSessionsPerWeek} bắt buộc/tuần`);
  }
  return parts.length > 0 ? parts.join(" · ") : null;
}
