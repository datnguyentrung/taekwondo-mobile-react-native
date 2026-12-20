import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { marketingApi } from '../api/marketing.api';
import { useRecruitmentTrends } from './recruitmentTrendQueries';
import type { RecruitmentTrendFilter } from '../domain/recruitmentTrends';

const mockState = { activeTenant: { tenantId: 'tenant' }, user: { userId: 'actor', permissions: ['MARKETING_DASHBOARD_READ'] } };
jest.mock('@/features/authentication/store/auth.store', () => ({ useAuthStore: (select: (state: typeof mockState) => unknown) => select(mockState) }));
jest.mock('../api/marketing.api', () => ({ marketingApi: { getRecruitmentTrends: jest.fn() } }));

it('loads real buckets, isolates filters and refreshes the current series while keeping cache on failure', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  jest.mocked(marketingApi.getRecruitmentTrends).mockResolvedValue([{ key: '2026-12-08', recruitment: { leadCount: 11, trialAttendedCount: 3, paidEnrollmentCount: 2 } }]);
  let filter: RecruitmentTrendFilter = { period: 'this_month', teamId: 'team-a' };
  const hook = await renderHook(() => ({ ...useRecruitmentTrends(filter) }), { wrapper });
  await waitFor(() => expect(hook.result.current.data?.[0].enrolled).toBe(11));
  expect(marketingApi.getRecruitmentTrends).toHaveBeenLastCalledWith(expect.objectContaining({ teamId: 'team-a', granularity: 'DAILY' }), expect.any(AbortSignal));
  filter = { period: 'this_month', userId: 'user-b' };
  jest.mocked(marketingApi.getRecruitmentTrends).mockResolvedValue([]);
  await hook.rerender({});
  await waitFor(() => expect(hook.result.current.data).toEqual([]));
  expect(marketingApi.getRecruitmentTrends).toHaveBeenLastCalledWith(expect.objectContaining({ userId: 'user-b', teamId: undefined }), expect.any(AbortSignal));
  expect(client.getQueryCache().getAll()).toHaveLength(2);
  jest.mocked(marketingApi.getRecruitmentTrends).mockRejectedValue(new Error('Network'));
  await act(async () => { await hook.result.current.refetch(); });
  await waitFor(() => expect(hook.result.current.isError).toBe(true));
  expect(hook.result.current.data).toEqual([]);
  await hook.unmount(); client.clear();
});
