/* eslint-disable import/first -- mocks must be registered before module imports. */

jest.mock('@/infrastructure/notifications/notificationService', () => ({
  notificationService: {
    platform: 'IOS',
    cleanup: jest.fn().mockResolvedValue(undefined),
    getToken: jest.fn(),
  },
}));
jest.mock('../api/authApi', () => ({
  authApi: { getAccount: jest.fn(), refresh: jest.fn(), updateFcm: jest.fn() },
}));
jest.mock('@/infrastructure/query/queryClient', () => ({
  queryClient: { clear: jest.fn(), refetchQueries: jest.fn(), cancelQueries: jest.fn().mockResolvedValue(undefined) },
}));
jest.mock('@/infrastructure/query/queryCacheStore', () => ({
  clearQueryCache: jest.fn().mockResolvedValue(undefined),
  deleteQueryCacheByScope: jest.fn().mockResolvedValue(undefined),
  deleteQueryCacheByPermSigMismatch: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('./authSessionStorageService', () => ({
  authSessionStorageService: {
    migrateLegacyKeys: jest.fn().mockResolvedValue(undefined),
    tokens: { read: jest.fn(), write: jest.fn(), clear: jest.fn() },
    snapshot: { read: jest.fn(), write: jest.fn(), clear: jest.fn() },
    clear: jest.fn().mockResolvedValue(undefined),
  },
}));
jest.mock('../domain/isAccessTokenUsable', () => ({ isAccessTokenUsable: () => true }));

import { AxiosError } from 'axios';

import { connectivity } from '@/infrastructure/query/connectivity';
import { authApi } from '../api/authApi';
import { useAuthStore } from '../store/auth.store';
import { authSessionStorageService as storage } from './authSessionStorageService';
import { authSessionService } from './authSessionService';

const snapshot = {
  user: { userId: 'u1', permissions: ['COURSE_READ'], roles: [] },
  activeTenant: { tenantId: 't1' },
  availableTenants: [],
  requiresTenantSelection: false,
  activeContext: { personId: 'p1', relationshipType: 'OWNER' },
  availableContexts: [],
  requiresContextSelection: false,
};

const networkError = () => new AxiosError('Network Error', 'ERR_NETWORK');
const http = (status: number) =>
  Object.assign(new AxiosError('x'), { response: { status, data: null, headers: {}, statusText: '', config: {} } });

describe('offline session', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    connectivity.reset();
    (storage.tokens.read as jest.Mock).mockResolvedValue({ accessToken: 'a', refreshToken: 'r' });
    (storage.snapshot.read as jest.Mock).mockResolvedValue(snapshot);
  });

  it('opens read-only from the stored session when the network is down', async () => {
    (authApi.getAccount as jest.Mock).mockRejectedValue(networkError());
    await authSessionService.bootstrap();

    const state = useAuthStore.getState();
    expect(state.status).toBe('authenticated');
    expect(state.offlineSession).toBe(true);
    expect(connectivity.getSnapshot().sessionVerified).toBe(false);
  });

  it('still shows recovery when there is no stored session to trust', async () => {
    (storage.snapshot.read as jest.Mock).mockResolvedValue(null);
    (authApi.getAccount as jest.Mock).mockRejectedValue(networkError());
    await authSessionService.bootstrap();
    expect(useAuthStore.getState().status).toBe('recoverable-error');
  });

  it('confirms the session once the server answers and unlocks writes', async () => {
    (authApi.getAccount as jest.Mock).mockRejectedValueOnce(networkError());
    await authSessionService.bootstrap();

    (authApi.getAccount as jest.Mock).mockResolvedValue({ ...snapshot, accessToken: 'a' });
    await authSessionService.verifyOfflineSession();

    expect(useAuthStore.getState().offlineSession).toBe(false);
    expect(connectivity.getSnapshot().sessionVerified).toBe(true);
  });

  it('ends the session when the server rejects it with 401', async () => {
    (authApi.getAccount as jest.Mock).mockRejectedValueOnce(networkError());
    await authSessionService.bootstrap();

    (authApi.getAccount as jest.Mock).mockRejectedValue(http(401));
    await authSessionService.verifyOfflineSession();

    expect(useAuthStore.getState().status).toBe('anonymous');
    expect(connectivity.getSnapshot().sessionVerified).toBe(true);
  });

  it('stays read-only while the network is still failing', async () => {
    (authApi.getAccount as jest.Mock).mockRejectedValue(networkError());
    await authSessionService.bootstrap();
    await authSessionService.verifyOfflineSession();
    expect(useAuthStore.getState().offlineSession).toBe(true);
  });
});
