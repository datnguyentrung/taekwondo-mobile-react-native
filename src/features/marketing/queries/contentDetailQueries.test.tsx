import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { marketingApi } from '../api/marketing.api';
import { useMarketingContentDetail, useSyncMarketingContent } from './contentDetailQueries';
import { remainingSyncSeconds } from '../domain/manualSync';

const mockCacheContent = jest.fn();
jest.mock('../api/marketing.api', () => ({ marketingApi: { getContentById: jest.fn(), getContentHistory: jest.fn(), syncContent: jest.fn() } }));
jest.mock('../store/marketing.store', () => ({ useMarketingStore: { getState: () => ({ cacheContent: mockCacheContent }) } }));
jest.mock('@/features/authentication/store/auth.store', () => {
  const state = { activeTenant: { tenantId: 'tenant' }, user: { userId: 'actor', permissions: ['MARKETING_CONTENT_READ'] } };
  return { useAuthStore: Object.assign((select: (value: typeof state) => unknown) => select(state), { getState: () => state }) };
});
const dto = { marketingContentId: 'post', syncStatus: 'SUCCESS', viewCount: null, likeCount: 0, commentCount: 3, shareCount: null, contentType: 'ARTICLE', serverTime: '2026-12-08T11:30:00+07:00', nextManualSyncAt: null };
beforeEach(() => { jest.clearAllMocks(); jest.mocked(marketingApi.getContentById).mockResolvedValue(dto); jest.mocked(marketingApi.getContentHistory).mockResolvedValue({content: []} as never); });
function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { gcTime: 0 } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return { client, wrapper };
}
it('loads details without a list cache and refreshes current metrics and history', async () => {
  const { client, wrapper } = setup();
  const hook = await renderHook(() => useMarketingContentDetail('post'), { wrapper });
  await waitFor(() => expect(hook.result.current.item?.comments).toBe(3));
  expect(hook.result.current.item?.likes).toBe(0);
  expect(hook.result.current.item?.views).toBeNull();
  expect(marketingApi.getContentById).toHaveBeenCalledWith('post', expect.any(AbortSignal));
  jest.mocked(marketingApi.getContentById).mockResolvedValue({...dto, viewCount: 25, likeCount: 5, shareCount: 0});
  await act(async () => { await hook.result.current.refresh(); });
  await waitFor(() => expect(hook.result.current.item?.views).toBe(25));
  expect(hook.result.current.item?.shares).toBe(0);
  expect(marketingApi.getContentById).toHaveBeenCalledTimes(2);
  expect(marketingApi.getContentHistory).toHaveBeenCalledTimes(2);
  expect(mockCacheContent).toHaveBeenLastCalledWith(expect.objectContaining({viewCount: 25}));
  await hook.unmount(); client.clear();
});
it.each(['ACCEPTED', 'COOLDOWN'] as const)('updates the countdown from %s without fetching the list', async status => {
  const { client, wrapper } = setup();
  const otherKey = ['marketing-content-detail', 'other-tenant', 'actor', 'post'];
  client.setQueryData(otherKey, { dto, receivedAt: 1 });
  jest.mocked(marketingApi.syncContent).mockResolvedValue({status, reason: null, nextManualSyncAt: '2026-12-08T11:35:00+07:00', serverTime: '2026-12-08T11:30:00+07:00'});
  const hook = await renderHook(() => ({ content: useMarketingContentDetail('post'), sync: useSyncMarketingContent() }), { wrapper });
  await waitFor(() => expect(hook.result.current.content.item).toBeTruthy());
  await act(async () => { await hook.result.current.sync.mutateAsync('post'); });
  await waitFor(() => expect(hook.result.current.content.deadline).not.toBeNull());
  expect(remainingSyncSeconds(hook.result.current.content.deadline, Date.now())).toBeGreaterThan(298);
  expect(marketingApi.getContentById).toHaveBeenCalledTimes(1);
  expect(client.getQueryData(otherKey)).toEqual({dto, receivedAt: 1});
  await hook.unmount(); client.clear();
});
it('keeps visible metrics after refresh fails', async () => {
  const { client, wrapper } = setup();
  const hook = await renderHook(() => {
    const result = useMarketingContentDetail('post');
    return { ...result, failed: result.detail.isError };
  }, { wrapper });
  await waitFor(() => expect(hook.result.current.item).toBeTruthy());
  jest.mocked(marketingApi.getContentById).mockRejectedValue(new Error('Network'));
  await act(async () => { await hook.result.current.refresh(); });
  await waitFor(() => expect(hook.result.current.failed).toBe(true));
  expect(hook.result.current.item?.comments).toBe(3);
  await hook.unmount(); client.clear();
});
