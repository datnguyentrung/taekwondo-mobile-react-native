import { AxiosError, AxiosHeaders } from 'axios';
import {
  formatDateDDMMYYYY,
  formatSessionTypeLabel,
  formatTimeRangeShort,
  formatWeekdayDate,
  getAdminLeaveStatusMeta,
  getAdminTabSummary,
  getReviewerDisplayName,
  isLeaveAlreadyProcessedError,
} from './adminLeaveRequest';

describe('adminLeaveRequest domain helpers', () => {
  it('maps status badges according to admin convention', () => {
    expect(getAdminLeaveStatusMeta('PENDING')).toEqual({ label: 'Chờ duyệt', tone: 'warning' });
    expect(getAdminLeaveStatusMeta('APPROVED')).toEqual({ label: 'Đã duyệt', tone: 'success' });
    expect(getAdminLeaveStatusMeta('REJECTED')).toEqual({ label: 'Từ chối', tone: 'primary' });
    expect(getAdminLeaveStatusMeta('CANCELLED')).toEqual({ label: 'Đã hủy', tone: 'neutral' });
  });

  it('formats tab summaries cleanly', () => {
    expect(getAdminTabSummary('PENDING', 3)).toBe('3 đơn đang chờ xét duyệt');
    expect(getAdminTabSummary('APPROVED', 2)).toBe('2 đơn đã phê duyệt');
    expect(getAdminTabSummary('REJECTED', 1)).toBe('1 đơn đã từ chối');
    expect(getAdminTabSummary('ALL', 6)).toBe('6 đơn xin nghỉ');
  });

  it('formats date and time helpers', () => {
    expect(formatTimeRangeShort('18:00:00', '19:30:00')).toBe('18:00–19:30');
    expect(formatDateDDMMYYYY('2026-12-09')).toBe('09/12/2026');
    expect(formatWeekdayDate('2026-12-09')).toBe('Thứ tư, 09/12/2026');
    expect(formatSessionTypeLabel('STANDARD')).toBe('Tiêu chuẩn');
    expect(formatSessionTypeLabel('REQUIRED')).toBe('Bắt buộc');
  });

  it('resolves reviewer display name with fallback chain', () => {
    expect(
      getReviewerDisplayName({
        userId: 'u1',
        phoneNumber: '0901234567',
        status: 'ACTIVE',
        lastLoginAt: null,
        persons: [{ personId: 'p1', fullName: 'Nguyễn Văn Quản Lý', personCode: 'NV001', currentBelt: 'D4', status: 'ACTIVE' }],
      }),
    ).toBe('Nguyễn Văn Quản Lý');

    expect(
      getReviewerDisplayName({
        userId: 'u2',
        phoneNumber: '0901234567',
        status: 'ACTIVE',
        lastLoginAt: null,
        persons: [],
      }),
    ).toBe('0901234567');

    expect(getReviewerDisplayName(null)).toBe('Quản lý trung tâm');
  });

  it('detects already-processed 409 conflict errors', () => {
    const err = new AxiosError('Conflict', '409', undefined, undefined, {
      status: 409,
      statusText: 'Conflict',
      headers: new AxiosHeaders(),
      config: { headers: new AxiosHeaders() },
      data: { code: 'LEAVE_REQUEST_ALREADY_PROCESSED' },
    });
    expect(isLeaveAlreadyProcessedError(err)).toBe(true);
    expect(isLeaveAlreadyProcessedError(new Error('network'))).toBe(false);
  });
});
