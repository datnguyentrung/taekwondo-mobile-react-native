import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { marketingApi } from '../api/marketing.api';
import { useMarketingOverview } from './marketingOverviewQueries';
import type { RecruitmentTrendFilter } from '../domain/recruitmentTrends';

const mockState = { activeTenant: { tenantId: 'tenant' }, user: { userId: 'actor', permissions: ['MARKETING_DASHBOARD_READ'] } };
jest.mock('@/features/authentication/store/auth.store', () => ({ useAuthStore: (select: (state: typeof mockState) => unknown) => select(mockState) }));
jest.mock('../api/marketing.api', () => ({ marketingApi: {
  getDashboardOverview: jest.fn(), getAcquisitionSources: jest.fn(), getDashboardAlerts: jest.fn(), getOverviewPerformance: jest.fn(),
} }));
it('uses backend aggregates and independently refreshes sources with scoped filter keys', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  jest.mocked(marketingApi.getDashboardOverview).mockResolvedValue({ recruitment: { leadCount: 2 } } as never);
  jest.mocked(marketingApi.getAcquisitionSources).mockResolvedValue([{ key: 'FACEBOOK', recruitment: { leadCount: 2, trialAttendedCount: 0, paidEnrollmentCount: 0 } }]);
  jest.mocked(marketingApi.getDashboardAlerts).mockResolvedValue([]);
  jest.mocked(marketingApi.getOverviewPerformance).mockResolvedValue([]);
  let filter: RecruitmentTrendFilter = { period: 'this_month', teamId: 'a' };
  const hook = await renderHook(() => {
    const queries = useMarketingOverview(filter);
    return { sources: { ...queries.sources }, overview: { ...queries.overview } };
  }, { wrapper });
  await waitFor(() => expect(hook.result.current.sources.data?.[0].enrolled).toBe(2));
  expect(hook.result.current.overview.data?.recruitment.leadCount).toBe(2);
  expect(marketingApi.getAcquisitionSources).toHaveBeenLastCalledWith(expect.objectContaining({ teamId: 'a', comparePreviousPeriod: true, fromDate: expect.any(String), toDate: expect.any(String) }), expect.any(AbortSignal));
  jest.mocked(marketingApi.getAcquisitionSources).mockRejectedValue(new Error('Network'));
  await act(async () => { await hook.result.current.sources.refetch(); });
  await waitFor(() => expect(hook.result.current.sources.isError).toBe(true));
  expect(hook.result.current.sources.data?.[0].enrolled).toBe(2);
  expect(hook.result.current.overview.isSuccess).toBe(true);
  filter = { period: 'this_week', userId: 'b' };
  jest.mocked(marketingApi.getAcquisitionSources).mockResolvedValue([]);
  await hook.rerender({});
  await waitFor(() => expect(hook.result.current.sources.data).toEqual([]));
  expect(marketingApi.getAcquisitionSources).toHaveBeenLastCalledWith(expect.objectContaining({ userId: 'b', teamId: undefined }), expect.any(AbortSignal));
  await hook.unmount(); client.clear();
});
