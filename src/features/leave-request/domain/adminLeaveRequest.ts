import { getApiErrorCode, getHttpErrorStatus } from '@/infrastructure/http/httpError';
import type { UserSimpleResponse } from '@/features/user/api/user.dto';
import type { StatusBadgeTone } from '@/shared/ui/StatusBadge';
import type { LeaveRequestStatus } from '../constants/leave-request.constants';

export type AdminLeaveTab = 'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL';

export const ADMIN_LEAVE_TABS: readonly { value: AdminLeaveTab; label: string }[] = [
  { value: 'PENDING', label: 'Chờ duyệt' },
  { value: 'APPROVED', label: 'Đã duyệt' },
  { value: 'REJECTED', label: 'Từ chối' },
  { value: 'ALL', label: 'Tất cả' },
];

export interface AdminLeaveStatusMeta {
  label: string;
  tone: StatusBadgeTone;
}

const ADMIN_STATUS_META: Record<LeaveRequestStatus, AdminLeaveStatusMeta> = {
  PENDING: { label: 'Chờ duyệt', tone: 'warning' },
  APPROVED: { label: 'Đã duyệt', tone: 'success' },
  REJECTED: { label: 'Từ chối', tone: 'primary' },
  CANCELLED: { label: 'Đã hủy', tone: 'neutral' },
};

export function getAdminLeaveStatusMeta(status: LeaveRequestStatus): AdminLeaveStatusMeta {
  return ADMIN_STATUS_META[status];
}

export function getAdminTabSummary(tab: AdminLeaveTab, total: number): string {
  switch (tab) {
    case 'PENDING':
      return `${total} đơn đang chờ xét duyệt`;
    case 'APPROVED':
      return `${total} đơn đã phê duyệt`;
    case 'REJECTED':
      return `${total} đơn đã từ chối`;
    case 'ALL':
      return `${total} đơn xin nghỉ`;
  }
}

export function getAdminEmptyCopy(tab: AdminLeaveTab): { title: string; subtitle: string } {
  switch (tab) {
    case 'PENDING':
      return {
        title: 'Không có đơn chờ duyệt',
        subtitle: 'Tất cả đơn xin nghỉ của học viên đã được xử lý.',
      };
    case 'APPROVED':
      return {
        title: 'Chưa có đơn đã duyệt',
        subtitle: 'Các đơn xin nghỉ được phê duyệt sẽ hiển thị tại đây.',
      };
    case 'REJECTED':
      return {
        title: 'Chưa có đơn từ chối',
        subtitle: 'Các đơn xin nghỉ bị từ chối sẽ hiển thị tại đây.',
      };
    case 'ALL':
      return {
        title: 'Chưa có đơn xin nghỉ',
        subtitle: 'Hiện chưa có đơn xin nghỉ nào trong hệ thống.',
      };
  }
}

const WEEKDAY_LABELS = [
  'Chủ nhật',
  'Thứ hai',
  'Thứ ba',
  'Thứ tư',
  'Thứ năm',
  'Thứ sáu',
  'Thứ bảy',
] as const;

export function formatTimeShort(time?: string | null): string {
  if (!time) return '';
  return time.split(':').slice(0, 2).join(':');
}

export function formatTimeRangeShort(start?: string | null, end?: string | null): string {
  const s = formatTimeShort(start);
  const e = formatTimeShort(end);
  if (s && e) return `${s}–${e}`;
  return s || e || '';
}

export function formatDateDDMMYYYY(isoDate?: string | null): string {
  if (!isoDate) return '';
  const parts = isoDate.slice(0, 10).split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatWeekdayDate(isoDate?: string | null): string {
  if (!isoDate) return '';
  const parts = isoDate.slice(0, 10).split('-');
  if (parts.length !== 3) return isoDate;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  const weekday = WEEKDAY_LABELS[date.getDay()] ?? '';
  const formatted = `${parts[2]}/${parts[1]}/${parts[0]}`;
  return weekday ? `${weekday}, ${formatted}` : formatted;
}

export function formatShortTimestamp(isoTimestamp?: string | null): string {
  if (!isoTimestamp) return '—';
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return '—';
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const mo = String(date.getMonth() + 1).padStart(2, '0');
  return `${hh}:${mm} · ${dd}/${mo}`;
}

export function formatFullTimestamp(isoTimestamp?: string | null): string {
  if (!isoTimestamp) return '—';
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return '—';
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const mo = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${hh}:${mm} · ${dd}/${mo}/${yyyy}`;
}

export function formatSessionTypeLabel(sessionType?: string | null): string | null {
  if (!sessionType) return null;
  if (sessionType === 'STANDARD') return 'Tiêu chuẩn';
  if (sessionType === 'REQUIRED') return 'Bắt buộc';
  return sessionType;
}

export function getReviewerDisplayName(user?: UserSimpleResponse | null): string {
  const fullName = user?.persons?.[0]?.fullName?.trim();
  if (fullName) return fullName;
  const phone = user?.phoneNumber?.trim();
  if (phone) return phone;
  return 'Quản lý trung tâm';
}

export function isLeaveAlreadyProcessedError(error: unknown): boolean {
  const code = getApiErrorCode(error);
  if (code === 'LEAVE_REQUEST_ALREADY_PROCESSED') return true;
  return getHttpErrorStatus(error) === 409;
}
