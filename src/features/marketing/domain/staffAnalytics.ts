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
export type StaffKpiItem = Pick<StaffTarget, 'marketingTargetId' | 'scope' | 'targetType' | 'periodType' | 'periodStart' | 'periodEnd' | 'targetValue'> & {
  actualValue: number | null;
  completionPercentage: number | null;
};
export interface StaffCurrent {
  staff: { fullName: string | null; teamNames: string[] };
  currentKpi: { asOfDate: string; items: StaffKpiItem[] } | null;
  monthlyTrend: { year: number; points: StaffMonth[] } | null;
}
export interface StaffReport {
  fromDate: string;
  toDate: string;
  recruitment: {
    paidEnrollmentCount: number;
    leadCount: number;
    trialAttendedCount: number;
    conversionPercentage: number | null;
    overdueCount: number;
  };
  content: { contentPrimary: number; contentParticipated: number; primaryViews: number | null } | null;
  referral: { newVisitors: number; chatStarted: number; leadCount: number; paidEnrollmentCount: number };
}
interface StaffMonth {
  month: string;
  paidEnrollmentCount: number;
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
export function monthlyStaffSeries(points: StaffMonth[]) {
  return [...points].sort((a, b) => a.month.localeCompare(b.month)).map(point => ({
    month: `${point.month.slice(5, 7)}/${point.month.slice(0, 4)}`, paidCount: point.paidEnrollmentCount,
  }));
}
export type StaffTargetKind = 'monthly_enrollment' | 'weekly_content';

function formatYmd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function staffTargetInput(
  userId: string,
  value: string,
  kind: StaffTargetKind = 'monthly_enrollment',
  now = new Date(),
) {
  if (!/^\d+$/.test(value.trim()) || Number(value) < 1 || Number(value) > 2147483647) {
    throw new Error('Chỉ tiêu phải là số nguyên dương.');
  }

  if (kind === 'weekly_content') {
    const day = now.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday);
    const nextMonday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 7);
    return {
      scope: 'USER',
      marketingTeamId: null,
      userId,
      targetType: 'CONTENT_PUBLISHED',
      periodType: 'WEEKLY',
      periodStart: formatYmd(monday),
      periodEnd: formatYmd(nextMonday),
      targetValue: Number(value),
    };
  }

  return {
    scope: 'USER',
    marketingTeamId: null,
    userId,
    targetType: 'PAID_ENROLLMENT',
    periodType: 'MONTHLY',
    periodStart: formatYmd(new Date(now.getFullYear(), now.getMonth(), 1)),
    periodEnd: formatYmd(new Date(now.getFullYear(), now.getMonth() + 1, 1)),
    targetValue: Number(value),
  };
}

export function monthlyTargetInput(userId: string, value: string, now = new Date()) {
  return staffTargetInput(userId, value, 'monthly_enrollment', now);
}
