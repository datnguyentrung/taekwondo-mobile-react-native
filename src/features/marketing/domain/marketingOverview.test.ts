import { acquisitionSources, percentageChange, overviewCount } from './marketingOverview';

it('shows the actual two leads by source including unknown acquisition', () => {
  const rows = acquisitionSources([
    { key: 'FACEBOOK', recruitment: { leadCount: 1, trialAttendedCount: 0, paidEnrollmentCount: 0 } },
    { key: 'UNKNOWN', recruitment: { leadCount: 1, trialAttendedCount: 0, paidEnrollmentCount: 0 } },
  ]);
  expect(rows.reduce((sum, row) => sum + row.enrolled, 0)).toBe(2);
  expect(rows.map(row => row.label)).toEqual(['Facebook', 'Chưa xác định']);
  expect(rows[1].source).toBeUndefined();
});
it('keeps platform sources distinct rather than folding YouTube, Zalo or referrals into Other', () => {
  expect(acquisitionSources(['YOUTUBE', 'ZALO', 'REFERRAL', 'OTHER'].map(key => ({ key,
    recruitment: { leadCount: 1, trialAttendedCount: 0, paidEnrollmentCount: 0 },
  }))).map(row => row.label).sort()).toEqual(['Giới thiệu', 'Khác', 'YouTube', 'Zalo']);
});
it('does not invent growth when the previous period is missing or zero', () => {
  expect(percentageChange(2, 1)).toBe('+100%');
  expect(percentageChange(1, 2)).toBe('-50%');
  expect(percentageChange(2, 0)).toBe('—');
  expect(percentageChange(2, null)).toBe('—');
  expect(overviewCount(null)).toBe('—');
  expect(overviewCount(0)).toBe('0');
});
