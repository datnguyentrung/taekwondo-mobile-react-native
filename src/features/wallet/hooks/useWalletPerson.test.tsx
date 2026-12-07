import React, { type ReactNode } from 'react';
import { renderHook, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthSession } from '@/features/authentication';
import { usePerson } from '@/features/person';
import { walletApi } from '../api/walletApi';
import type { WalletResponse } from '../api/wallet.dto';
import { useWalletByPerson } from '../queries/walletQueries';
import { useWalletPerson } from './useWalletPerson';

jest.mock('@/features/authentication', () => ({ useAuthSession: jest.fn() }));
jest.mock('@/features/person', () => ({ usePerson: jest.fn() }));
jest.mock('../api/walletApi', () => ({ walletApi: { getByPerson: jest.fn() } }));

const person = { personId: 'p1', personCode: 'HV001', fullName: 'Học viên' } as WalletResponse['person'];
const wallet: WalletResponse = { walletId: 'w1', person, balance: 150000, status: 'ACTIVE', createdAt: '', updatedAt: '' };
const clients: QueryClient[] = [];
function wrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  clients.push(client);
  return function WalletQueryWrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}
beforeEach(() => {
  jest.clearAllMocks();
  (useAuthSession as jest.Mock).mockReturnValue({ activeContext: { personId: 'p1' } });
  (usePerson as jest.Mock).mockReturnValue({ data: undefined, isLoading: false, isError: false });
  (walletApi.getByPerson as jest.Mock).mockResolvedValue(wallet);
});
afterEach(() => clients.splice(0).forEach((client) => client.clear()));

it('loads account student information from wallet without enabling the person API', async () => {
  const { result } = await renderHook(() => useWalletPerson(undefined, 'account'), { wrapper: wrapper() });
  await waitFor(() => expect(result.current.data).toEqual(person));
  expect(usePerson).toHaveBeenCalledWith(undefined);
  expect(walletApi.getByPerson).toHaveBeenCalledWith('p1');
});
it('shares one wallet request between student summary and balance observers', async () => {
  const { result } = await renderHook(() => ({
    person: useWalletPerson(undefined, 'account'),
    balance: useWalletByPerson('p1'),
  }), { wrapper: wrapper() });
  await waitFor(() => expect(result.current.person.data?.personId).toBe('p1'));
  expect(result.current.balance.data?.balance).toBe(150000);
  expect(walletApi.getByPerson).toHaveBeenCalledTimes(1);
});
it('keeps administrative person-code resolution separate from account wallet loading', async () => {
  (usePerson as jest.Mock).mockReturnValue({ data: person });
  const { result } = await renderHook(() => useWalletPerson('HV001', 'admin-student'), { wrapper: wrapper() });
  expect(result.current.data).toBe(person);
  expect(usePerson).toHaveBeenCalledWith('HV001');
  expect(walletApi.getByPerson).not.toHaveBeenCalled();
});
it.each([false, true])('does not fetch without an active person or when disabled (%s)', async (enabled) => {
  if (enabled) (useAuthSession as jest.Mock).mockReturnValue({ activeContext: null });
  await renderHook(() => useWalletPerson(undefined, 'account', enabled), { wrapper: wrapper() });
  expect(usePerson).toHaveBeenCalledWith(undefined);
  expect(walletApi.getByPerson).not.toHaveBeenCalled();
});
