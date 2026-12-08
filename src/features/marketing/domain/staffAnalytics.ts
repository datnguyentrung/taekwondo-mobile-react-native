import type { MarketingOverviewData, OverviewProgress } from './marketingOverview';
import type { RecruitmentTrendFilter } from './recruitmentTrends';

export interface StaffPerformance {
  subjectId: string; leadGenerated: number; trialAttended: number; paidEnrollment: number;
  contentPrimary: number; contentParticipated: number; primaryViews: number | null;
  kpiCompletionPercentage: number | null; kpiStatus: string;
}
export interface StaffTarget {
  marketingTargetId: string; scope: string; userId: string | null; marketingTeamId: string | null;
  targetType: string; periodType: string; periodStart: string; periodEnd: string; targetValue: number;
}
export interface StaffProgress extends OverviewProgress { target: StaffTarget; status: string }
export interface StaffDetail {
  overview: MarketingOverviewData & {
    recruitment: MarketingOverviewData['recruitment'] & { overdueCount: number };
    referral: MarketingOverviewData['referral'] & { chatStarted: number; leadCount: number; paidEnrollmentCount: number };
  };
  kpi: StaffProgress[];
  recruitmentRewardEligible: number;
  rewardStatus: string;
}
export type StaffFilter = RecruitmentTrendFilter;
export interface StaffAnalyticsMember {
  id: string; name: string; groupId: string; groupIds: string[]; groupName: string;
  paidCount: number | null; enrolledCount: number | null; conversionRate: number | null;
  primaryContentCount: number | null; participatedContentCount: number | null;
  weeklyKpiPercent: number | null;
}
export function staffMetrics(row?: StaffPerformance, weekly?: StaffPerformance) {
  return {
    paidCount: row?.paidEnrollment ?? null, enrolledCount: row?.leadGenerated ?? null,
    conversionRate: row && row.leadGenerated > 0 ? row.paidEnrollment / row.leadGenerated * 100 : null,
    primaryContentCount: row?.contentPrimary ?? null, participatedContentCount: row?.contentParticipated ?? null,
    weeklyKpiPercent: weekly?.kpiStatus === 'AVAILABLE' ? weekly.kpiCompletionPercentage : null,
  };
}
export function weeklyKpiSummary(members: StaffAnalyticsMember[]) {
  const assigned = members.filter(member => member.weeklyKpiPercent != null);
  return { completed: assigned.filter(member => member.weeklyKpiPercent! >= 100).length,
    incomplete: assigned.filter(member => member.weeklyKpiPercent! < 100).length, assigned: assigned.length };
}
export function monthlyStaffSeries(buckets: { key: string; recruitment: { paidEnrollmentCount: number } }[]) {
  return [...buckets].sort((a, b) => a.key.localeCompare(b.key)).map(bucket => ({
    month: `${bucket.key.slice(5, 7)}/${bucket.key.slice(0, 4)}`, paidCount: bucket.recruitment.paidEnrollmentCount,
  }));
}
export function monthlyTargetInput(userId: string, value: string, now = new Date()) {
  if (!/^\d+$/.test(value.trim()) || Number(value) < 1 || Number(value) > 2147483647) throw new Error('Chỉ tiêu phải là số nguyên dương.');
  const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
  return { scope: 'USER', marketingTeamId: null, userId, targetType: 'PAID_ENROLLMENT', periodType: 'MONTHLY',
    periodStart: ymd(new Date(now.getFullYear(), now.getMonth(), 1)), periodEnd: ymd(new Date(now.getFullYear(), now.getMonth() + 1, 1)), targetValue: Number(value) };
}
