import type { MarketingTimePeriod, EnrollmentTrendPoint } from './marketing.types';

export interface RecruitmentTrendFilter {
  period: MarketingTimePeriod;
  teamId?: string;
  userId?: string;
  startDate?: string;
  endDate?: string;
}
export interface RecruitmentTrendParams {
  fromDate: string;
  toDate: string;
  granularity: 'DAILY' | 'WEEKLY' | 'MONTHLY';
  teamId?: string;
  userId?: string;
}
export interface RecruitmentTrendBucket {
  conversionPercentage?: number | null;
  key: string;
  recruitment: { leadCount: number; trialAttendedCount: number; paidEnrollmentCount: number };
}
const ymd = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** Backend date range is half-open; the custom end date in the UI is inclusive. */
export function recruitmentTrendParams(filter: RecruitmentTrendFilter, now = new Date()): RecruitmentTrendParams {
  let from = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let to = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  switch (filter.period) {
    case 'this_week': from.setDate(from.getDate() - (from.getDay() + 6) % 7); break;
    case 'this_month': from.setDate(1); break;
    case 'this_quarter': from = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1); break;
    case 'this_year': from = new Date(now.getFullYear(), 0, 1); break;
    case 'custom': {
      const parse = (value?: string) => {
        if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Chọn ngày bắt đầu và kết thúc.');
        const [y, m, d] = value.split('-').map(Number);
        const date = new Date(y, m - 1, d);
        if (ymd(date) !== value) throw new Error('Ngày không hợp lệ.');
        return date;
      };
      from = parse(filter.startDate);
      to = parse(filter.endDate);
      to.setDate(to.getDate() + 1);
      break;
    }
  }
  const days = (Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) - Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) / 86400000;
  if (days <= 0 || days > 366) throw new Error('Khoảng thời gian phải từ 1 đến 366 ngày.');
  return { fromDate: ymd(from), toDate: ymd(to), granularity: days > 90 ? 'MONTHLY' : days > 31 ? 'WEEKLY' : 'DAILY', teamId: filter.teamId, userId: filter.userId };
}

export function mapRecruitmentTrends(buckets: RecruitmentTrendBucket[]): EnrollmentTrendPoint[] {
  return [...buckets].sort((a, b) => a.key.localeCompare(b.key)).map(bucket => {
    const date = bucket.key.slice(0, 10);
    const [year, month, day] = date.split('-');
    return { label: `${day}/${month}/${year}`, enrolled: bucket.recruitment.leadCount,
      trial: bucket.recruitment.trialAttendedCount, paid: bucket.recruitment.paidEnrollmentCount };
  });
}
