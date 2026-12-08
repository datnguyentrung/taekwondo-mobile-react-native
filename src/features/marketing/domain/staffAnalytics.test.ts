import { monthlyStaffSeries, monthlyTargetInput, staffMetrics, weeklyKpiSummary, type StaffAnalyticsMember, type StaffPerformance } from './staffAnalytics';
const row: StaffPerformance = { subjectId: 'u', leadGenerated: 2, trialAttended: 1, paidEnrollment: 1,
  contentPrimary: 3, contentParticipated: 2, primaryViews: null, kpiCompletionPercentage: 80, kpiStatus: 'AVAILABLE' };
it('maps backend recruitment fields and keeps unavailable metrics distinct from zero', () => {
  expect(staffMetrics(row, row)).toMatchObject({ enrolledCount: 2, paidCount: 1, conversionRate: 50, primaryContentCount: 3, weeklyKpiPercent: 80 });
  expect(staffMetrics()).toMatchObject({ enrolledCount: null, weeklyKpiPercent: null });
  expect(staffMetrics(row, { ...row, kpiCompletionPercentage: null, kpiStatus: 'UNASSIGNED' }).weeklyKpiPercent).toBeNull();
  expect(staffMetrics({ ...row, leadGenerated: 0 }).conversionRate).toBeNull();
});
it('uses 100 percent completion and excludes unassigned staff from the KPI denominator', () => {
  const members = [100, 80, 0, null].map(weeklyKpiPercent => ({ weeklyKpiPercent })) as StaffAnalyticsMember[];
  expect(weeklyKpiSummary(members)).toEqual({ completed: 1, incomplete: 2, assigned: 3 });
});
it('uses real monthly buckets without filling missing months', () => {
  expect(monthlyStaffSeries([
    { key: '2026-12-01 00:00:00', recruitment: { paidEnrollmentCount: 11 } },
    { key: '2026-02-01', recruitment: { paidEnrollmentCount: 3 } },
  ])).toEqual([{ month: '02/2026', paidCount: 3 }, { month: '12/2026', paidCount: 11 }]);
  expect(monthlyStaffSeries([])).toEqual([]);
});
it('writes a user-specific target with an exclusive next-month boundary', () => {
  expect(monthlyTargetInput('user', '12', new Date(2026, 11, 8))).toEqual({ scope: 'USER', userId: 'user', marketingTeamId: null,
    targetType: 'PAID_ENROLLMENT', periodType: 'MONTHLY', periodStart: '2026-12-01', periodEnd: '2027-01-01', targetValue: 12 });
});
it.each(['', '0', '-1', '1.5', '1a', '2147483648'])('rejects invalid target %s', value => {
  expect(() => monthlyTargetInput('u', value)).toThrow();
});
