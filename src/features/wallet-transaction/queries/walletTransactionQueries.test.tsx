import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { javaApi } from '@/infrastructure/http/httpClient';
import type { WalletTransactionDirection } from '@/features/wallet/constants/wallet.constants';
import { useWalletTransaction, useWalletTransactions } from './walletTransactionQueries';

jest.mock('@/infrastructure/http/httpClient', () => ({ javaApi: { get: jest.fn() } }));

const page = (id: string, pageNumber = 0, last = true) => ({
  data: { content: [{ walletTransactionId: id }], pageNumber, last, totalElements: 2 },
});

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return { client, wrapper };
}

beforeEach(() => jest.clearAllMocks());

it('does not request an unscoped transaction list before the person resolves', async () => {
  const { client, wrapper } = setup();
  const hook = await renderHook(() => useWalletTransactions(), { wrapper });
  expect(javaApi.get).not.toHaveBeenCalled();
  await hook.unmount(); client.clear();
});

it('paginates the selected person and resets rows when the direction changes', async () => {
  jest.mocked(javaApi.get).mockResolvedValueOnce(page('credit-1', 0, false))
    .mockResolvedValueOnce(page('credit-2', 1)).mockResolvedValueOnce(page('debit-1'));
  const { client, wrapper } = setup();
  const hook = await renderHook(({ direction }: { direction: WalletTransactionDirection }) => useWalletTransactions('person-1', direction), {
    wrapper, initialProps: { direction: 'CREDIT' },
  });
  await waitFor(() => expect(hook.result.current.items).toHaveLength(1));
  await act(async () => { await hook.result.current.loadNextPage(); });
  await waitFor(() => expect(hook.result.current.items).toHaveLength(2));
  expect(javaApi.get).toHaveBeenLastCalledWith('/wallet-transactions', {
    params: expect.objectContaining({ personId: 'person-1', direction: 'CREDIT', page: 1 }), signal: expect.any(AbortSignal),
  });
  await hook.rerender({ direction: 'DEBIT' });
  await waitFor(() => expect(hook.result.current.items.map((item) => item.walletTransactionId)).toEqual(['debit-1']));
  await hook.unmount(); client.clear();
});

it('refreshes only the current list and replaces older pages', async () => {
  jest.mocked(javaApi.get).mockResolvedValueOnce(page('old', 0, false)).mockResolvedValueOnce(page('older', 1)).mockResolvedValueOnce(page('new'));
  const { client, wrapper } = setup();
  const unrelated = jest.fn().mockResolvedValue('value');
  await client.fetchQuery({ queryKey: ['unrelated'], queryFn: unrelated });
  const hook = await renderHook(() => useWalletTransactions('person-1'), { wrapper });
  await waitFor(() => expect(hook.result.current.isSuccess).toBe(true));
  await act(async () => { await hook.result.current.loadNextPage(); });
  await act(async () => { await hook.result.current.refreshFirstPage(); });
  await waitFor(() => expect(hook.result.current.items.map((item) => item.walletTransactionId)).toEqual(['new']));
  expect(unrelated).toHaveBeenCalledTimes(1);
  await hook.unmount(); client.clear();
});

it('loads the selected transaction detail endpoint', async () => {
  jest.mocked(javaApi.get).mockResolvedValue({ data: { walletTransactionId: 'tx-1', note: 'Chi tiết' } });
  const { client, wrapper } = setup();
  const hook = await renderHook(() => useWalletTransaction('tx-1'), { wrapper });
  await waitFor(() => expect(hook.result.current.data?.note).toBe('Chi tiết'));
  expect(javaApi.get).toHaveBeenCalledWith('/wallet-transactions/tx-1');
  await hook.unmount(); client.clear();
});
