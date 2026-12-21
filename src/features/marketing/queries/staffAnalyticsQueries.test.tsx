import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { marketingApi } from '../api/marketing.api';
import { fetchMarketingRoster } from '../services/marketingRoster';
import { useSaveStaffTarget, useStaffDetailAnalytics, useStaffDirectory } from './staffAnalyticsQueries';
import type { StaffFilter, StaffTarget } from '../domain/staffAnalytics';
import { recruitmentTrendParams } from '../domain/recruitmentTrends';
const mockPermissions = ['MARKETING_DASHBOARD_READ', 'MARKETING_PERFORMANCE_READ', 'MARKETING_TEAM_READ', 'MARKETING_TEAM_MEMBER_READ'];
const mockState = { activeTenant: { tenantId: 'tenant' }, user: { userId: 'actor', permissions: mockPermissions } };
jest.mock('@/features/authentication/store/auth.store', () => ({ useAuthStore: (select: (state: typeof mockState) => unknown) => select(mockState) }));
jest.mock('../api/marketing.api', () => ({ marketingApi: { getStaffPerformanceRows: jest.fn(), getStaffCurrent: jest.fn(), getStaffReport: jest.fn(), createTarget: jest.fn(), updateTarget: jest.fn() } }));
jest.mock('../services/marketingRoster', () => ({ ...jest.requireActual('../services/marketingRoster'), fetchMarketingRoster: jest.fn() }));
const row = { subjectId: 'user', leadGenerated: 2, trialAttended: 1, paidEnrollment: 1, contentPrimary: 3, contentParticipated: 2, primaryViews: null, kpiCompletionPercentage: 80, kpiStatus: 'AVAILABLE' };
function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false, gcTime: 0 } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return { client, wrapper };
}
beforeEach(() => {
  jest.clearAllMocks();
  mockState.user.permissions = mockPermissions;
  jest.mocked(fetchMarketingRoster).mockResolvedValue([{ team: { marketingTeamId: 'team', name: 'Nhóm A' }, members: [{ userId: 'user', fullName: 'An' }] }] as never);
  jest.mocked(marketingApi.getStaffPerformanceRows).mockResolvedValue({ content: [row], last: true } as never);
  jest.mocked(marketingApi.getStaffCurrent).mockResolvedValue({
    staff: { fullName: 'Tên đúng ID', teamNames: ['Nhóm B'] },
    currentKpi: { asOfDate: '2026-12-21', items: [] },
    monthlyTrend: { year: 2026, points: [{ month: '2026-12', paidEnrollmentCount: 1 }] },
  });
  jest.mocked(marketingApi.getStaffReport).mockImplementation(async (_id, dates) => ({
    ...dates,
    recruitment: { leadCount: 2, trialAttendedCount: 1, paidEnrollmentCount: 1, overdueCount: 0, conversionPercentage: 50 },
    content: null,
    referral: { newVisitors: 0, chatStarted: 0, leadCount: 0, paidEnrollmentCount: 0 },
  }));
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
it('loads staff in two requests and only refreshes the report when the period changes', async () => {
  const { client, wrapper } = setup();
  const initialFilter: StaffFilter = { period: 'this_month' };
  let filter = initialFilter;
  const hook = await renderHook(() => useStaffDetailAnalytics('other-user', filter), { wrapper });
  await waitFor(() => expect(hook.result.current.monthlySeries?.[0]).toEqual({ month: '12/2026', paidCount: 1 }));
  expect(hook.result.current.name).toBe('Tên đúng ID');
  expect(hook.result.current.groupName).toBe('Nhóm B');
  expect(marketingApi.getStaffCurrent).toHaveBeenCalledWith('other-user', expect.any(AbortSignal));
  const { fromDate, toDate } = recruitmentTrendParams(initialFilter);
  expect(marketingApi.getStaffReport).toHaveBeenCalledWith('other-user', { fromDate, toDate }, expect.any(AbortSignal));
  expect(marketingApi.getStaffReport).toHaveBeenCalledTimes(1);
  expect(marketingApi.getStaffCurrent).toHaveBeenCalledTimes(1);
  expect(fetchMarketingRoster).not.toHaveBeenCalled();
  expect(marketingApi.getStaffPerformanceRows).not.toHaveBeenCalled();

  filter = { period: 'custom', startDate: '2025-01-01', endDate: '2025-01-31' };
  await hook.rerender({});
  await waitFor(() => expect(hook.result.current.report.data?.toDate).toBe('2025-02-01'));
  expect(marketingApi.getStaffReport).toHaveBeenCalledTimes(2);
  expect(marketingApi.getStaffCurrent).toHaveBeenCalledTimes(1);
  expect(hook.result.current.current.data?.currentKpi?.asOfDate).toBe('2026-12-21');
  filter = initialFilter;
  await hook.rerender({});
  await waitFor(() => expect(hook.result.current.report.data?.fromDate).toBe(fromDate));
  expect(marketingApi.getStaffReport).toHaveBeenCalledTimes(2);
  await hook.unmount(); client.clear();
});
it('skips the report when only roster permissions are available', async () => {
  mockState.user.permissions = ['MARKETING_TEAM_READ', 'MARKETING_TEAM_MEMBER_READ'];
  jest.mocked(marketingApi.getStaffCurrent).mockResolvedValue({
    staff: { fullName: 'Tên đúng ID', teamNames: ['Nhóm B'] }, currentKpi: null, monthlyTrend: null,
  });
  const { client, wrapper } = setup();
  const hook = await renderHook(() => useStaffDetailAnalytics('other-user', { period: 'this_month' }), { wrapper });
  await waitFor(() => expect(hook.result.current.name).toBe('Tên đúng ID'));
  expect(marketingApi.getStaffReport).not.toHaveBeenCalled();
  expect(fetchMarketingRoster).not.toHaveBeenCalled();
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
