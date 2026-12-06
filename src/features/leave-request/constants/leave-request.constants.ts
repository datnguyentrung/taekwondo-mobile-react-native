export type LeaveRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
export type LeaveRequestPurpose = 'EARLY_LEAVE' | 'LEAVE' | 'MAKEUP';
export type RequesterType = 'STUDENT' | 'SYSTEM_EMPLOYEE';
export type ScheduleImpactType = 'LEAVE_SESSION' | 'MAKEUP_SESSION';

export const LeaveRequestStatusValues = [
  'PENDING',
  'APPROVED',
  'REJECTED',
  'CANCELLED',
] as const satisfies readonly LeaveRequestStatus[];

export const RequesterTypeValues = [
  'STUDENT',
  'SYSTEM_EMPLOYEE',
] as const satisfies readonly RequesterType[];

export const LeaveRequestStatusLabel: Record<LeaveRequestStatus, string> = {
  PENDING: 'Chờ duyệt',
  APPROVED: 'Đã được phê duyệt',
  REJECTED: 'Không được phê duyệt',
  CANCELLED: 'Đã hủy',
};

export const LeaveRequestPurposeLabel: Record<LeaveRequestPurpose, string> = {
  EARLY_LEAVE: 'Xin về sớm',
  LEAVE: 'Xin nghỉ phép',
  MAKEUP: 'Nghỉ phép & tập bù',
};

export const RequesterTypeLabel: Record<RequesterType, string> = {
  STUDENT: 'Học viên',
  SYSTEM_EMPLOYEE: 'Nhân viên hệ thống',
};

export const ScheduleImpactTypeValues = [
  'LEAVE_SESSION',
  'MAKEUP_SESSION',
] as const satisfies readonly ScheduleImpactType[];

export const ScheduleImpactTypeLabel: Record<ScheduleImpactType, string> = {
  LEAVE_SESSION: 'Buổi nghỉ',
  MAKEUP_SESSION: 'Buổi học bù',
};
