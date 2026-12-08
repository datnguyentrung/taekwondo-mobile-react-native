import { recruitmentTrendParams, mapRecruitmentTrends } from './recruitmentTrends';

const now = new Date(2026, 11, 8, 14);
it.each([
  ['today', '2026-12-08', 'DAILY'],
  ['this_week', '2026-12-07', 'DAILY'],
  ['this_month', '2026-12-01', 'DAILY'],
  ['this_quarter', '2026-10-01', 'WEEKLY'],
  ['this_year', '2026-01-01', 'MONTHLY'],
] as const)('uses the backend date contract for %s', (period, fromDate, granularity) => {
  expect(recruitmentTrendParams({ period, teamId: 'team', userId: 'user' }, now)).toEqual({
    fromDate, toDate: '2026-12-09', granularity, teamId: 'team', userId: 'user',
  });
});
it('converts inclusive custom end date across a year boundary', () => {
  expect(recruitmentTrendParams({ period: 'custom', startDate: '2026-12-31', endDate: '2026-12-31' }, now))
    .toMatchObject({ fromDate: '2026-12-31', toDate: '2027-01-01', granularity: 'DAILY' });
});
it.each([
  { startDate: '', endDate: '' },
  { startDate: '2026-02-30', endDate: '2026-03-02' },
  { startDate: '2026-12-08', endDate: '2026-12-07' },
  { startDate: '2025-01-01', endDate: '2026-12-08' },
])('rejects invalid custom range %j', range => {
  expect(() => recruitmentTrendParams({ period: 'custom', ...range }, now)).toThrow();
});
it('maps backend buckets without synthesizing missing dates or counts', () => {
  expect(mapRecruitmentTrends([
    { key: '2026-12-08 00:00:00', recruitment: { leadCount: 11, trialAttendedCount: 3, paidEnrollmentCount: 0 } },
    { key: '2026-12-01', recruitment: { leadCount: 3, trialAttendedCount: 1, paidEnrollmentCount: 1 } },
  ])).toEqual([
    { label: '01/12/2026', enrolled: 3, trial: 1, paid: 1 },
    { label: '08/12/2026', enrolled: 11, trial: 3, paid: 0 },
  ]);
  expect(mapRecruitmentTrends([])).toEqual([]);
});
