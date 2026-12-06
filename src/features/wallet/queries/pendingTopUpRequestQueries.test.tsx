import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { javaApi } from '@/infrastructure/http/httpClient';
import { usePendingTopUpRequests } from './pendingTopUpRequestQueries';

jest.mock('@/infrastructure/http/httpClient', () => ({ javaApi: { get: jest.fn() } }));
jest.mock('./walletTopUpRequestQueries', () => ({ walletTopUpRequestKeys: { all: ['wallet-top-up-requests'] } }));

it('loads pending requests for the selected person and isolates the next person cache', async () => {
  jest.mocked(javaApi.get).mockResolvedValueOnce({ data: { content: [{ topUpRequestId: 'request-1' }], pageNumber: 0, last: false } })
    .mockResolvedValueOnce({ data: { content: [{ topUpRequestId: 'request-2' }], pageNumber: 1, last: true } })
    .mockResolvedValueOnce({ data: { content: [], pageNumber: 0, last: true } });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  const hook = await renderHook(({ personId }: { personId: string | undefined }) => usePendingTopUpRequests(personId), {
    initialProps: { personId: undefined },
    wrapper: ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });
  expect(javaApi.get).not.toHaveBeenCalled();
  await hook.rerender({ personId: 'person-1' });
  await waitFor(() => expect(hook.result.current.items).toHaveLength(1));
  await act(async () => { await hook.result.current.loadNextPage(); });
  await waitFor(() => expect(hook.result.current.items).toHaveLength(2));
  expect(javaApi.get).toHaveBeenLastCalledWith('/wallet-top-up-requests/person/person-1/pending', {
    params: expect.objectContaining({ page: 1, size: expect.any(Number) }), signal: expect.any(AbortSignal),
  });
  await hook.rerender({ personId: 'person-2' });
  await waitFor(() => expect(hook.result.current.isSuccess).toBe(true));
  expect(hook.result.current.items).toEqual([]);
  await hook.unmount(); client.clear();
});
