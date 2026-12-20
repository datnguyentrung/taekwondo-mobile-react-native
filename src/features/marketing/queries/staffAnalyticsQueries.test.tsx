import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { marketingApi } from '../api/marketing.api';
import { fetchMarketingRoster } from '../services/marketingRoster';
import { useSaveStaffTarget, useStaffDetailAnalytics, useStaffDirectory } from './staffAnalyticsQueries';
import type { StaffFilter, StaffTarget } from '../domain/staffAnalytics';
import { recruitmentTrendParams } from '../domain/recruitmentTrends';
const mockState = { activeTenant: { tenantId: 'tenant' }, user: { userId: 'actor', permissions: ['MARKETING_DASHBOARD_READ', 'MARKETING_TEAM_READ'] } };
jest.mock('@/features/authentication/store/auth.store', () => ({ useAuthStore: (select: (state: typeof mockState) => unknown) => select(mockState) }));
jest.mock('../api/marketing.api', () => ({ marketingApi: { getStaffPerformanceRows: jest.fn(), getUserPerformance: jest.fn(), getRecruitmentTrends: jest.fn(), createTarget: jest.fn(), updateTarget: jest.fn() } }));
jest.mock('../services/marketingRoster', () => ({ ...jest.requireActual('../services/marketingRoster'), fetchMarketingRoster: jest.fn() }));
const row = { subjectId: 'user', leadGenerated: 2, trialAttended: 1, paidEnrollment: 1, contentPrimary: 3, contentParticipated: 2, primaryViews: null, kpiCompletionPercentage: 80, kpiStatus: 'AVAILABLE' };
function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false, gcTime: 0 } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return { client, wrapper };
}
beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(fetchMarketingRoster).mockResolvedValue([{ team: { marketingTeamId: 'team', name: 'Nhóm A' }, members: [{ userId: 'user', fullName: 'An' }] }] as never);
  jest.mocked(marketingApi.getStaffPerformanceRows).mockResolvedValue({ content: [row], last: true } as never);
  jest.mocked(marketingApi.getUserPerformance).mockResolvedValue({ recruitmentRewardEligible: 1, kpi: [] } as never);
  jest.mocked(marketingApi.getRecruitmentTrends).mockResolvedValue([{ key: '2026-12-01', recruitment: { leadCount: 2, trialAttendedCount: 1, paidEnrollmentCount: 1 } }]);
});
it('loads real recruitment and weekly KPI fields and scopes both queries by team', async () => {
  const { client, wrapper } = setup();
  let filter: StaffFilter = { period: 'this_month' };
  const hook = await renderHook(() => useStaffDirectory(filter), { wrapper });
  await waitFor(() => expect(hook.result.current.staff[0]?.weeklyKpiPercent).toBe(80));
  expect(hook.result.current.staff[0]).toMatchObject({ name: 'An', enrolledCount: 2, conversionRate: 50, paidCount: 1 });
  expect(marketingApi.getStaffPerformanceRows).toHaveBeenCalledWith(expect.objectContaining({ metric: 'KPI_COMPLETION', kpiType: 'CONTENT_PUBLISHED', kpiPeriod: 'WEEKLY' }), expect.any(AbortSignal));
  filter = { period: 'this_week', teamId: 'team' };
  await hook.rerender({});
  await waitFor(() => expect(marketingApi.getStaffPerformanceRows).toHaveBeenCalledWith(expect.objectContaining({ teamId: 'team', metric: 'KPI_COMPLETION' }), expect.any(AbortSignal)));
  await hook.unmount(); client.clear();
});
it('loads the requested detail directly and never substitutes the first roster member', async () => {
  const { client, wrapper } = setup();
  const hook = await renderHook(() => {
    const result = useStaffDetailAnalytics('other-user', { period: 'this_month' });
    return { ...result, detail: { ...result.detail }, months: { ...result.months } };
  }, { wrapper });
  await waitFor(() => expect(hook.result.current.months.data?.[0]).toEqual({ month: '12/2026', paidCount: 1 }));
  expect(hook.result.current.name).toBe('other-user');
  expect(marketingApi.getUserPerformance).toHaveBeenCalledWith('other-user', expect.objectContaining({ userId: 'other-user' }), expect.any(AbortSignal));
  expect(marketingApi.getUserPerformance).toHaveBeenCalledWith('other-user', recruitmentTrendParams({ period: 'today', userId: 'other-user' }), expect.any(AbortSignal));
  expect(marketingApi.getRecruitmentTrends).toHaveBeenCalledWith(expect.objectContaining({ userId: 'other-user', granularity: 'MONTHLY' }), expect.any(AbortSignal));
  jest.mocked(marketingApi.getUserPerformance).mockRejectedValue(new Error('Missing user'));
  await act(async () => { await hook.result.current.detail.refetch(); });
  await waitFor(() => expect(hook.result.current.detail.isError).toBe(true));
  expect(hook.result.current.name).not.toBe('An');
  await hook.unmount(); client.clear();
});
it('persists an individual override instead of editing a default KPI or only updating local state', async () => {
  const { client, wrapper } = setup();
  jest.mocked(marketingApi.createTarget).mockResolvedValue({ marketingTargetId: 'target' });
  const hook = await renderHook(() => useSaveStaffTarget('user'), { wrapper });
  await act(async () => { await hook.result.current.mutateAsync({ value: '12', existing: { scope: 'USER_DEFAULT' } as StaffTarget }); });
  expect(marketingApi.createTarget).toHaveBeenCalledWith(expect.objectContaining({ userId: 'user', scope: 'USER', targetValue: 12 }));
  expect(marketingApi.updateTarget).not.toHaveBeenCalled();
  await expect(hook.result.current.mutateAsync({ value: '15', existing: { scope: 'USER', periodStart: '2000-01-01' } as StaffTarget })).rejects.toThrow('KPI đã bắt đầu');
  expect(marketingApi.updateTarget).not.toHaveBeenCalled();
  await hook.unmount(); client.clear();
});
