import type { LeadSource } from './marketing.types';
import type { RecruitmentTrendBucket } from './recruitmentTrends';

export interface OverviewRecruitment {
  leadCount: number; trialAttendedCount: number; paidEnrollmentCount: number;
}
export interface OverviewProgress {
  target: { targetType: string; periodType: string; targetValue: number };
  actualValue: number | null; completionPercentage: number | null;
}
export interface MarketingOverviewData {
  recruitment: OverviewRecruitment;
  previousPeriod: OverviewRecruitment | null;
  recruitmentConversionPercentage: number | null;
  recruitmentTarget: number | null;
  recruitmentTargetCompletionPercentage: number | null;
  content: { contentCount: number; viewCount: number | null; likeCount: number | null; commentCount: number | null; shareCount: number | null };
  referral: { newVisitors: number };
  previousReferral: { newVisitors: number } | null;
  kpi: OverviewProgress[];
}
export interface OverviewAlert { type: string; count: number | null; status: string }
export interface OverviewPerformance { subjectId: string; leadGenerated: number; paidEnrollment: number }
export interface AcquisitionSourceItem { key: string; label: string; enrolled: number; source?: LeadSource }
const SOURCE_LABELS: Record<string, string> = {
  FACEBOOK: 'Facebook', TIKTOK: 'TikTok', YOUTUBE: 'YouTube', ZALO: 'Zalo',
  REFERRAL: 'Giới thiệu', DIRECT: 'Trực tiếp', OTHER: 'Khác', UNKNOWN: 'Chưa xác định',
};
export function acquisitionSources(buckets: RecruitmentTrendBucket[]): AcquisitionSourceItem[] {
  return buckets.map(bucket => ({ key: bucket.key, label: SOURCE_LABELS[bucket.key] ?? bucket.key,
    enrolled: bucket.recruitment.leadCount,
    source: ({ FACEBOOK: 'facebook', TIKTOK: 'tiktok', DIRECT: 'direct', OTHER: 'other' } as Record<string, LeadSource>)[bucket.key],
  })).sort((a, b) => b.enrolled - a.enrolled || a.key.localeCompare(b.key));
}
export function percentageChange(current?: number | null, previous?: number | null): string {
  if (current == null || previous == null || previous === 0) return '—';
  const change = (current - previous) / previous * 100;
  return `${change > 0 ? '+' : ''}${change.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`;
}
export function overviewCount(value?: number | null): string {
  return value == null ? '—' : value.toLocaleString('vi-VN');
}
export function overviewPercent(value?: number | null): string {
  return value == null ? '—' : `${value.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%`;
}
