import { QueryClient, QueryClientProvider, type InfiniteData } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { PageResponse } from '@/infrastructure/http/pagination.types';
import { socialAccountsApi, type SocialAccount } from '../api/socialAccounts.api';
import { useCreateMarketingContent, useMarketingTeamOptions, useSocialAccountActions, useSocialAccounts } from './socialAccountQueries';
import { useMarketingStore } from '../store/marketing.store';
jest.mock('../api/marketing.api', () => ({ marketingApi: {} }));

jest.mock('../api/socialAccounts.api', () => ({ socialAccountsApi: { save: jest.fn(), token: jest.fn(), status: jest.fn(), verify: jest.fn(), createContent: jest.fn(), list: jest.fn(), teams: jest.fn() } }));
jest.mock('@/features/authentication/store/auth.store', () => {
  const state = { activeTenant: { tenantId: 'tenant' }, user: { userId: 'actor' } };
  return { useAuthStore: Object.assign((selector: (value: typeof state) => unknown) => selector(state), { getState: () => state }) };
});

const account: SocialAccount = { marketingSocialAccountId: 'new', platform: 'FACEBOOK', externalAccountId: 'fb', displayName: 'New', marketingTeamIds: ['team'], active: true, hasToken: true, version: 0 };
const page = <T,>(content: T[]): PageResponse<T> => ({ content, pageNumber: 0, pageSize: 30, totalElements: content.length, totalPages: content.length ? 1 : 0, first: true, last: true, empty: !content.length });
const data = (items: SocialAccount[]): InfiniteData<PageResponse<SocialAccount>, number> => ({ pages: [page(items)], pageParams: [0] });
beforeEach(() => jest.clearAllMocks());

it('puts the created content response into the content store', async () => {
  const client = new QueryClient({ defaultOptions: { mutations: { gcTime: 0 } } });
  useMarketingStore.setState({ contents: [] });
  jest.mocked(socialAccountsApi.createContent).mockResolvedValue({ marketingContentId: 'created', title: 'Server title', platform: 'YOUTUBE' });
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const hook = await renderHook(() => useCreateMarketingContent(), { wrapper });
  await act(async () => { await hook.result.current.mutateAsync({ canonicalUrl: 'https://youtu.be/post', contentType: 'VIDEO', marketingTeamId: 'team', marketingSocialAccountId: 'account', primaryUserId: 'actor', primaryPersonId: 'person', contributors: [] }); });
  expect(useMarketingStore.getState().contents).toEqual([expect.objectContaining({ id: 'created', title: 'Server title', platform: 'youtube' })]);
  await hook.unmount();
  client.clear();
});

it.each(['VERIFIED', 'FAILED', 'DISABLED', 'CREDENTIAL_REQUIRED'])('keeps the account cache unchanged after verification returns %s', async status => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const key = ['marketing-social-accounts', 'tenant', 'actor', undefined, false];
  client.setQueryData(key, data([account]));
  const cached = client.getQueryData(key);
  const updatedAt = client.getQueryState(key)?.dataUpdatedAt;
  const result = { status, detail: status === 'FAILED' ? 'INVALID_TOKEN' : null };
  jest.mocked(socialAccountsApi.verify).mockResolvedValue(result);
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const hook = await renderHook(() => ({ actions: useSocialAccountActions(), list: useSocialAccounts() }), { wrapper });
  await act(async () => { expect(await hook.result.current.actions.verify(account.marketingSocialAccountId)).toEqual(result); });
  expect(socialAccountsApi.verify).toHaveBeenCalledWith(account.marketingSocialAccountId);
  expect(socialAccountsApi.list).not.toHaveBeenCalled();
  expect(client.getQueryData(key)).toBe(cached);
  expect(client.getQueryState(key)?.dataUpdatedAt).toBe(updatedAt);
  expect(client.getQueryState(key)?.isInvalidated).toBe(false);
  expect(hook.result.current.actions.busy).toBe(false);
  await hook.unmount();
  client.clear();
});

it('resets pending state without invalidating the list when verification throws', async () => {
  const client = new QueryClient();
  const key = ['marketing-social-accounts', 'tenant', 'actor', undefined, false];
  client.setQueryData(key, data([account]));
  const cached = client.getQueryData(key);
  jest.mocked(socialAccountsApi.verify).mockRejectedValue(new Error('Network error'));
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const hook = await renderHook(() => ({ actions: useSocialAccountActions(), list: useSocialAccounts() }), { wrapper });
  await act(async () => { await expect(hook.result.current.actions.verify(account.marketingSocialAccountId)).rejects.toThrow('Network error'); });
  expect(hook.result.current.actions.busy).toBe(false);
  expect(client.getQueryData(key)).toBe(cached);
  expect(client.getQueryState(key)?.isInvalidated).toBe(false);
  expect(socialAccountsApi.list).not.toHaveBeenCalled();
  await hook.unmount();
  client.clear();
});

it('uses the POST response across matching caches and remounts without GETs', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const key = ['marketing-social-accounts', 'tenant', 'actor', undefined, false];
  const matching = ['marketing-social-accounts', 'tenant', 'actor', 'team', true];
  const excluded = ['marketing-social-accounts', 'tenant', 'actor', 'other-team', false];
  const otherTenant = ['marketing-social-accounts', 'other-tenant', 'actor', undefined, false];
  for (const queryKey of [key, matching, excluded, otherTenant]) client.setQueryData(queryKey, data([]));
  client.setQueryData(['marketing-social-teams', 'tenant', 'actor'], { pages: [page([{ marketingTeamId: 'team', name: 'Team' }])], pageParams: [0] }, { updatedAt: 1 });
  jest.mocked(socialAccountsApi.save).mockResolvedValue(account);
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const hook = await renderHook(() => ({ actions: useSocialAccountActions(), list: useSocialAccounts(), teams: useMarketingTeamOptions() }), { wrapper });
  await act(async () => { await hook.result.current.actions.save(null, { platform: 'FACEBOOK', externalAccountId: 'fb', displayName: 'New', marketingTeamIds: ['team'], accessToken: 'secret' }); });
  await waitFor(() => expect(hook.result.current.list.items).toEqual([account]));
  expect(client.getQueryData(matching)).toEqual(data([account]));
  expect(client.getQueryData(excluded)).toEqual(data([]));
  expect(client.getQueryData(otherTenant)).toEqual(data([]));
  await hook.unmount();
  const remount = await renderHook(() => ({ list: useSocialAccounts(), teams: useMarketingTeamOptions() }), { wrapper });
  expect(remount.result.current.list.items).toEqual([account]);
  expect(remount.result.current.teams.items).toHaveLength(1);
  expect(socialAccountsApi.list).not.toHaveBeenCalled();
  expect(socialAccountsApi.teams).not.toHaveBeenCalled();
  expect(JSON.stringify(client.getQueryData(key))).not.toContain('secret');
  await remount.unmount();
  client.clear();
});

it('updates edits, token writes and status responses without refetching, including filter membership', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const key = ['marketing-social-accounts', 'tenant', 'actor', undefined, false];
  const oldTeam = ['marketing-social-accounts', 'tenant', 'actor', 'team', true];
  const newTeam = ['marketing-social-accounts', 'tenant', 'actor', 'new-team', true];
  const otherActor = ['marketing-social-accounts', 'tenant', 'other-actor', undefined, false];
  for (const queryKey of [key, oldTeam, otherActor]) client.setQueryData(queryKey, data([account]));
  client.setQueryData(newTeam, data([]));
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const hook = await renderHook(() => ({ actions: useSocialAccountActions(), list: useSocialAccounts(), active: useSocialAccounts('new-team', true, true) }), { wrapper });
  let response = { ...account, displayName: 'Edited', marketingTeamIds: ['new-team'], version: 1 };
  jest.mocked(socialAccountsApi.save).mockResolvedValue(response);
  await act(async () => { await hook.result.current.actions.save(account.marketingSocialAccountId, { platform: 'FACEBOOK', externalAccountId: 'fb', displayName: 'Edited', marketingTeamIds: ['new-team'] }); });
  expect(client.getQueryData(oldTeam)).toEqual(data([]));
  expect(client.getQueryData(newTeam)).toEqual(data([response]));
  for (const token of ['secret', null]) {
    response = { ...response, hasToken: token !== null, version: response.version + 1 };
    jest.mocked(socialAccountsApi.token).mockResolvedValue(response);
    await act(async () => { await hook.result.current.actions.token(account.marketingSocialAccountId, token); });
    expect(client.getQueryData(key)).toEqual(data([response]));
    expect(JSON.stringify(client.getQueryData(key))).not.toContain('secret');
  }
  for (const active of [false, true]) {
    response = { ...response, active, version: response.version + 1 };
    jest.mocked(socialAccountsApi.status).mockResolvedValue(response);
    await act(async () => { await hook.result.current.actions.status(account.marketingSocialAccountId, active); });
    expect(client.getQueryData(newTeam)).toEqual(data(active ? [response] : []));
    expect(client.getQueryData(key)).toEqual(data([response]));
  }
  expect(client.getQueryData(otherActor)).toEqual(data([account]));
  expect(socialAccountsApi.list).not.toHaveBeenCalled();
  await hook.unmount();
  client.clear();
});

it('leaves cached data unchanged when a write fails', async () => {
  const client = new QueryClient();
  const key = ['marketing-social-accounts', 'tenant', 'actor', undefined, false];
  client.setQueryData(key, data([account]));
  jest.mocked(socialAccountsApi.status).mockRejectedValue(new Error('Failed'));
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const hook = await renderHook(() => useSocialAccountActions(), { wrapper });
  await act(async () => { await expect(hook.result.current.status(account.marketingSocialAccountId, false)).rejects.toThrow('Failed'); });
  expect(client.getQueryData(key)).toEqual(data([account]));
  expect(hook.result.current.busy).toBe(false);
  expect(socialAccountsApi.list).not.toHaveBeenCalled();
  await hook.unmount();
  client.clear();
});
