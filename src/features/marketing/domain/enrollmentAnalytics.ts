import type { LeadAcquisitionSource } from '@/contract/java-enums';
import { LeadAcquisitionSourceContract } from '@/contract/java-enums';
import { acquisitionSources, type OverviewAlert } from './marketingOverview';
import type { RecruitmentTrendBucket, RecruitmentTrendFilter } from './recruitmentTrends';

export interface RecruitmentStats {
  leadCount: number; contactedCount: number; trialBookedCount: number; trialAttendedCount: number;
  twoTrialsCount: number; registeredCount: number; paidEnrollmentCount: number;
  unassignedCount: number; overdueCount: number;
}
export interface EnrollmentFilter extends RecruitmentTrendFilter { acquisitionSource?: LeadAcquisitionSource }
export const enrollmentSourceOptions = [{ value: 'all', label: 'Tất cả nguồn' },
  ...LeadAcquisitionSourceContract.options.map(option => ({ value: option.code, label: option.label }))];

export function initialEnrollmentSource(source?: string): LeadAcquisitionSource | undefined {
  const upper = source?.toUpperCase();
  return LeadAcquisitionSourceContract.options.find(option => option.code === upper)?.code;
}
export function enrollmentFunnel(stats?: RecruitmentStats) {
  if (!stats) return [];
  const stages = [
    ['leadCount', 'Ghi danh mới'], ['contactedCount', 'Đã liên hệ'], ['trialBookedCount', 'Đã đặt lịch tập thử'],
    ['trialAttendedCount', 'Đã đến tập thử'], ['twoTrialsCount', 'Đã tham dự ít nhất 2 buổi thử'],
    ['registeredCount', 'Đã đăng ký học'], ['paidEnrollmentCount', 'Đăng ký đã đóng phí'],
  ] as const;
  return stages.map(([key, label]) => ({ key, label, count: stats[key],
    percentage: stats.leadCount > 0 ? stats[key] / stats.leadCount * 100 : null }));
}
export function enrollmentSources(buckets: RecruitmentTrendBucket[]) {
  return acquisitionSources(buckets).map(source => {
    const bucket = buckets.find(bucket => bucket.key === source.key)!;
    return { ...source, paid: bucket.recruitment.paidEnrollmentCount,
      conversionRate: bucket.conversionPercentage ?? null };
  });
}
const ACTIONS = [
  { key: 'UNASSIGNED_LEAD', label: 'Khách chưa phân công' },
  { key: 'UNTOUCHED_FOLLOW_UP', label: 'Khách quá hạn chăm sóc' },
  { key: 'REASSIGNMENT_SUGGESTED', label: 'Khách cần xem xét phân công lại' },
  { key: 'TRIAL_FOLLOW_UP', label: 'Khách cần chăm sóc sau tập thử' },
] as const;
export function enrollmentActions(alerts?: OverviewAlert[]) {
  return ACTIONS.map(action => ({ ...action,
    count: alerts?.find(alert => alert.type === action.key && alert.status === 'AVAILABLE')?.count ?? null,
  }));
}
