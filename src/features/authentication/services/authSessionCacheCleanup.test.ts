/* eslint-disable import/first -- mocks must be registered before module imports. */

jest.mock('@/infrastructure/notifications/notificationService', () => ({
  notificationService: {
    platform: 'IOS',
    cleanup: jest.fn().mockResolvedValue(undefined),
    getToken: jest.fn().mockResolvedValue(null),
  },
}));
jest.mock('../api/authApi', () => ({
  authApi: {
    getAccount: jest.fn(),
    refresh: jest.fn(),
    updateFcm: jest.fn(),
    logout: jest.fn(),
    logoutAll: jest.fn(),
    selectTenant: jest.fn(),
    switchContext: jest.fn(),
  },
}));
jest.mock('@/infrastructure/query/queryClient', () => ({
  queryClient: {
    clear: jest.fn(),
    refetchQueries: jest.fn(),
    cancelQueries: jest.fn().mockResolvedValue(undefined),
  },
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

import {
  clearQueryCache,
  deleteQueryCacheByPermSigMismatch,
  deleteQueryCacheByScope,
} from '@/infrastructure/query/queryCacheStore';
import { queryClient } from '@/infrastructure/query/queryClient';
import { authApi } from '../api/authApi';
import { useAuthStore } from '../store/auth.store';
import { authSessionStorageService as storage } from './authSessionStorageService';
import { authSessionService } from './authSessionService';

const sessionOf = (userId: string, tenantId: string, personId: string) => ({
  user: { userId, permissions: ['COURSE_READ'], roles: [] },
  activeTenant: { tenantId },
  availableTenants: [],
  requiresTenantSelection: false,
  activeContext: { personId, relationshipType: 'OWNER' },
  availableContexts: [],
  requiresContextSelection: false,
});

function signedInAs(userId: string, tenantId: string, personId: string) {
  useAuthStore.setState({ ...sessionOf(userId, tenantId, personId), status: 'authenticated', accessToken: 'a' } as never);
}

describe('session change → SQLite cache cleanup', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (storage.tokens.read as jest.Mock).mockResolvedValue({ accessToken: 'a', refreshToken: 'r' });
    signedInAs('u1', 't1', 'p1');
  });

  it('logout clears every cached row, memory cache and returns to anonymous', async () => {
    (authApi.logout as jest.Mock).mockResolvedValue(undefined);
    await authSessionService.logout();
    expect(clearQueryCache).toHaveBeenCalledTimes(1);
    expect(queryClient.clear).toHaveBeenCalled();
    expect(useAuthStore.getState().status).toBe('anonymous');
  });

  it('clears the cache even when the logout request fails (offline logout)', async () => {
    (authApi.logout as jest.Mock).mockRejectedValue(new Error('Network Error'));
    await expect(authSessionService.logout()).rejects.toThrow();
    expect(clearQueryCache).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().status).toBe('anonymous');
  });

  it('logout-all clears the cache', async () => {
    (authApi.logoutAll as jest.Mock).mockResolvedValue(undefined);
    await authSessionService.logoutAll();
    expect(clearQueryCache).toHaveBeenCalledTimes(1);
  });

  it('an invalidated session (refresh rejected) clears the cache', async () => {
    await authSessionService.invalidateSession('refresh-rejected');
    expect(clearQueryCache).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().status).toBe('anonymous');
  });

  it('switching tenant deletes only the previous tenant scope', async () => {
    (authApi.selectTenant as jest.Mock).mockResolvedValue({
      ...sessionOf('u1', 't2', 'p9'),
      accessToken: 'b',
    });
    await authSessionService.selectTenant({ tenantId: 't2' } as never);
    expect(deleteQueryCacheByScope).toHaveBeenCalledWith('t=t1:u=u1');
    expect(clearQueryCache).not.toHaveBeenCalled();
  });

  it('switching person deletes only the previous person scope', async () => {
    (authApi.switchContext as jest.Mock).mockResolvedValue({
      ...sessionOf('u1', 't1', 'p2'),
      accessToken: 'b',
    });
    await authSessionService.switchContext({ personId: 'p2' } as never);
    expect(deleteQueryCacheByScope).toHaveBeenCalledWith('t=t1:u=u1:p=p1');
    expect(clearQueryCache).not.toHaveBeenCalled();
  });

  it('logging in as another account never inherits the previous account scope', async () => {
    await authSessionService.invalidateSession('logout');
    signedInAs('u2', 't1', 'p7');
    (authApi.switchContext as jest.Mock).mockResolvedValue({ ...sessionOf('u2', 't1', 'p8'), accessToken: 'b' });
    await authSessionService.switchContext({ personId: 'p8' } as never);
    expect(deleteQueryCacheByScope).toHaveBeenCalledWith('t=t1:u=u2:p=p7');
    expect(deleteQueryCacheByScope).not.toHaveBeenCalledWith(expect.stringContaining('u=u1'));
  });

  it('cancels in-flight queries before clearing caches on logout and switchContext', async () => {
    (authApi.logout as jest.Mock).mockResolvedValue(undefined);
    await authSessionService.logout();
    expect(queryClient.cancelQueries).toHaveBeenCalledTimes(1);
    expect(queryClient.clear).toHaveBeenCalledTimes(1);

    jest.clearAllMocks();
    signedInAs('u1', 't1', 'p1');
    (authApi.switchContext as jest.Mock).mockResolvedValue({
      ...sessionOf('u1', 't1', 'p2'),
      accessToken: 'b',
    });
    await authSessionService.switchContext({ personId: 'p2' } as never);
    expect(queryClient.cancelQueries).toHaveBeenCalledTimes(1);
    expect(queryClient.clear).toHaveBeenCalledTimes(1);
  });

  it('clears RAM and mismatched SQLite rows only when permissionSignature changes', async () => {
    useAuthStore.getState().applyResponse(sessionOf('u1', 't1', 'p1') as never, 'a');
    jest.clearAllMocks();

    // Same permissions -> no cache clear
    (authApi.getAccount as jest.Mock).mockResolvedValue(sessionOf('u1', 't1', 'p1'));
    await authSessionService.refreshAccountPermissions({ force: true });
    expect(queryClient.clear).not.toHaveBeenCalled();
    expect(deleteQueryCacheByPermSigMismatch).not.toHaveBeenCalled();

    // Changed permissions -> clears RAM & mismatched SQLite rows
    (authApi.getAccount as jest.Mock).mockResolvedValue({
      ...sessionOf('u1', 't1', 'p1'),
      user: { userId: 'u1', permissions: ['COURSE_READ', 'COURSE_CREATE'], roles: [] },
    });
    await authSessionService.refreshAccountPermissions({ force: true });
    expect(queryClient.cancelQueries).toHaveBeenCalledTimes(1);
    expect(queryClient.clear).toHaveBeenCalledTimes(1);
    expect(deleteQueryCacheByPermSigMismatch).toHaveBeenCalledTimes(1);
  });

  it('respects the 5-minute cooldown for background permission sync', async () => {
    useAuthStore.getState().applyResponse(sessionOf('u1', 't1', 'p1') as never, 'a');
    (authApi.getAccount as jest.Mock).mockResolvedValue(sessionOf('u1', 't1', 'p1'));
    await authSessionService.refreshAccountPermissions();
    expect(authApi.getAccount).not.toHaveBeenCalled();
  });
});
