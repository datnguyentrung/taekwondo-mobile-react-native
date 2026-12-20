import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { marketingApi } from '../api/marketing.api';
import { useEnrollmentAnalytics } from './enrollmentAnalyticsQueries';
import type { EnrollmentFilter } from '../domain/enrollmentAnalytics';

const mockState = { activeTenant: { tenantId: 'tenant' }, user: { userId: 'actor', permissions: ['MARKETING_DASHBOARD_READ'] } };
jest.mock('@/features/authentication/store/auth.store', () => ({ useAuthStore: (select: (state: typeof mockState) => unknown) => select(mockState) }));
jest.mock('../api/marketing.api', () => ({ marketingApi: { getRecruitmentFunnel: jest.fn(), getAcquisitionSources: jest.fn(), getDashboardAlerts: jest.fn() } }));

it('fetches aggregates with the backend date/source contract, separates cache and preserves data on failure', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  jest.mocked(marketingApi.getRecruitmentFunnel).mockResolvedValue({ leadCount: 2, paidEnrollmentCount: 1 } as never);
  jest.mocked(marketingApi.getAcquisitionSources).mockResolvedValue([{ key: 'UNKNOWN', recruitment: { leadCount: 2, trialAttendedCount: 0, paidEnrollmentCount: 1 }, conversionPercentage: 50 }]);
  jest.mocked(marketingApi.getDashboardAlerts).mockResolvedValue([]);
  let filter: EnrollmentFilter = { period: 'this_month' };
  const hook = await renderHook(() => {
    const q = useEnrollmentAnalytics(filter);
    return { funnel: { ...q.funnel }, sources: { ...q.sources } };
  }, { wrapper });
  await waitFor(() => expect(hook.result.current.sources.data?.[0].enrolled).toBe(2));
  expect(hook.result.current.funnel.data?.leadCount).toBe(2);
  filter = { period: 'custom', startDate: '2026-12-01', endDate: '2026-12-08', acquisitionSource: 'UNKNOWN' };
  await hook.rerender({});
  await waitFor(() => expect(marketingApi.getRecruitmentFunnel).toHaveBeenLastCalledWith(expect.objectContaining({ fromDate: '2026-12-01', toDate: '2026-12-09', acquisitionSource: 'UNKNOWN' }), expect.any(AbortSignal)));
  await waitFor(() => expect(hook.result.current.funnel.isSuccess).toBe(true));
  expect(client.getQueryCache().getAll()).toHaveLength(6);
  jest.mocked(marketingApi.getRecruitmentFunnel).mockRejectedValue(new Error('Network'));
  await act(async () => { await hook.result.current.funnel.refetch(); });
  await waitFor(() => expect(hook.result.current.funnel.isError).toBe(true));
  expect(hook.result.current.funnel.data?.leadCount).toBe(2);
  expect(hook.result.current.sources.isSuccess).toBe(true);
  await hook.unmount(); client.clear();
});
