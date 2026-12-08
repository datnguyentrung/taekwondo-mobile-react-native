import { enrollmentActions, enrollmentFunnel, enrollmentSources, initialEnrollmentSource } from './enrollmentAnalytics';

export const recruitmentFixture = { leadCount: 2, contactedCount: 1, trialBookedCount: 1, trialAttendedCount: 0,
  twoTrialsCount: 0, registeredCount: 1, paidEnrollmentCount: 1, unassignedCount: 1, overdueCount: 0 };
it('uses every actual stage without forcing a monotonically decreasing funnel', () => {
  const stages = enrollmentFunnel(recruitmentFixture);
  expect(stages.map(stage => stage.count)).toEqual([2, 1, 1, 0, 0, 1, 1]);
  expect(stages.map(stage => stage.percentage)).toEqual([100, 50, 50, 0, 0, 50, 50]);
});
it('keeps missing data separate from zero and handles an empty cohort', () => {
  expect(enrollmentFunnel()).toEqual([]);
  expect(enrollmentFunnel({ ...recruitmentFixture, leadCount: 0, contactedCount: 0, trialBookedCount: 0, registeredCount: 0, paidEnrollmentCount: 0 }).every(stage => stage.percentage === null)).toBe(true);
  expect(enrollmentActions().every(action => action.count === null)).toBe(true);
});
it('keeps backend conversion rates and distinct sources', () => {
  const sources = enrollmentSources([
    { key: 'UNKNOWN', recruitment: { leadCount: 1, trialAttendedCount: 0, paidEnrollmentCount: 0 }, conversionPercentage: 0 },
    { key: 'YOUTUBE', recruitment: { leadCount: 1, trialAttendedCount: 0, paidEnrollmentCount: 1 }, conversionPercentage: 100 },
  ]);
  expect(sources.map(source => source.enrolled)).toEqual([1, 1]);
  expect(sources.find(source => source.key === 'YOUTUBE')).toMatchObject({ label: 'YouTube', paid: 1, conversionRate: 100 });
  expect(sources.find(source => source.key === 'UNKNOWN')).toMatchObject({ label: 'Chưa xác định', conversionRate: 0 });
});
it('does not make an unavailable action zero or treat TBot as an acquisition platform', () => {
  expect(enrollmentActions([{ type: 'UNASSIGNED_LEAD', count: 0, status: 'AVAILABLE' }])[0].count).toBe(0);
  expect(enrollmentActions([{ type: 'UNASSIGNED_LEAD', count: 0, status: 'UNAVAILABLE' }])[0].count).toBeNull();
  expect(initialEnrollmentSource('facebook')).toBe('FACEBOOK');
  expect(initialEnrollmentSource('UNKNOWN')).toBe('UNKNOWN');
  expect(initialEnrollmentSource('tbot')).toBeUndefined();
});
