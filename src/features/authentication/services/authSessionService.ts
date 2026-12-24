import { isAxiosError } from 'axios';

import { useNotificationStore } from '@/features/notification/store/notification.store';
import { configureAuthHttp } from '@/infrastructure/http/httpClient';
import { notificationService } from '@/infrastructure/notifications/notificationService';
import { connectivity } from '@/infrastructure/query/connectivity';
import {
  connectionRecovery,
  type VerifySessionOutcome,
} from '@/infrastructure/query/connectionRecovery';
import { queryClient } from '@/infrastructure/query/queryClient';
import {
  clearQueryCache,
  deleteQueryCacheByPermSigMismatch,
  deleteQueryCacheByScope,
} from '@/infrastructure/query/queryCacheStore';
import {
  buildPersonCacheScope,
  buildTenantCacheScope,
} from '@/infrastructure/query/sqliteQueryCache';
import { getInstallationId } from '@/infrastructure/storage/installationId';

import { authApi } from '../api/authApi';
import type {
  AuthResponse,
  LoginRequest,
  SelectTenantRequest,
  SwitchContextRequest,
} from '../api/auth.dto';
import { isAccessTokenUsable } from '../domain/isAccessTokenUsable';
import type {
  AuthSnapshot,
  AuthTokens,
  SessionInvalidReason,
} from '../domain/auth.types';
import { authStore, useAuthStore } from '../store/auth.store';
import { authSessionStorageService } from './authSessionStorageService';

function toSnapshot(response: AuthResponse): AuthSnapshot {
  return {
    user: response.user,
    activeTenant: response.activeTenant ?? null,
    availableTenants: response.availableTenants ?? [],
    requiresTenantSelection: response.requiresTenantSelection ?? !response.activeTenant,
    activeContext: response.activeContext,
    availableContexts: response.availableContexts ?? [],
    requiresContextSelection: response.requiresContextSelection,
  };
}

// Mirrors the store flag into the shared connectivity store so the HTTP client
// can refuse writes while the session is only the stored snapshot.
useAuthStore.subscribe((state, previous) => {
  if (state.offlineSession !== previous.offlineSession) {
    connectivity.setSessionVerified(!state.offlineSession);
  }
});

function isNetworkFailure(error: unknown): boolean {
  return isAxiosError(error) && !error.response;
}

const PERMISSION_SYNC_COOLDOWN_MS = 5 * 60 * 1000;
let verifyingOfflineSession: Promise<void> | null = null;
let refreshingPermissions: Promise<void> | null = null;

async function applyAndPersist(
  response: AuthResponse,
  accessToken: string,
): Promise<void> {
  const prevState = useAuthStore.getState();
  const prevPermSig = prevState.permissionSignature;
  const prevHadUser = Boolean(prevState.user);

  const snapshot = toSnapshot(response);
  await authSessionStorageService.snapshot.write(snapshot);
  useAuthStore.getState().applyResponse(response, accessToken);

  const nextPermSig = useAuthStore.getState().permissionSignature;
  if (prevHadUser && prevPermSig !== 'none' && prevPermSig !== nextPermSig) {
    if (__DEV__) {
      console.info('[AUTHZ] perm_sig_changed', { prevPermSig, nextPermSig });
    }
    await queryClient.cancelQueries?.();
    queryClient.clear();
    await deleteQueryCacheByPermSigMismatch?.(nextPermSig);
  }
}

async function persistPersonFaceImage(
  personId: string,
  faceImagePath: string | null,
): Promise<void> {
  const state = useAuthStore.getState();
  if (!state.user) return;

  state.updatePersonFaceImage(personId, faceImagePath);
  const updated = useAuthStore.getState();
  await authSessionStorageService.snapshot.write({
    user: updated.user!,
    activeTenant: updated.activeTenant,
    availableTenants: updated.availableTenants,
    requiresTenantSelection: updated.requiresTenantSelection,
    activeContext: updated.activeContext,
    availableContexts: updated.availableContexts,
    requiresContextSelection: updated.requiresContextSelection,
  });
}

async function persistRotatedSession(
  response: AuthResponse & AuthTokens,
): Promise<AuthResponse & AuthTokens> {
  await authSessionStorageService.tokens.write({
    accessToken: response.accessToken,
    refreshToken: response.refreshToken,
  });
  await applyAndPersist(response, response.accessToken);
  return response;
}

export type SyncFcmOptions = {
  requestPermission?: boolean;
  token?: string;
};

let notificationSyncChain: Promise<void> = Promise.resolve();
let lastSyncedFcmToken: string | null = null;

/**
 * Keeps FCM writes ordered so an older token cannot overwrite a refreshed
 * token. FCM registration is deliberately an Android-only app capability.
 */
function syncFcm(options: SyncFcmOptions = {}): Promise<void> {
  const operation = notificationSyncChain.catch(() => undefined).then(async () => {
    if (
      notificationService.platform !== 'ANDROID' ||
      !authStore.getAccessToken()
    ) {
      return;
    }

    const token = options.token ?? await notificationService.getToken({
      requestPermission: options.requestPermission ?? false,
    });
    if (!token || token === lastSyncedFcmToken || !authStore.getAccessToken()) {
      return;
    }

    await authApi.updateFcm(token, 'ANDROID');
    lastSyncedFcmToken = token;
  });

  notificationSyncChain = operation;
  return operation;
}

async function invalidateSession(reason: SessionInvalidReason): Promise<void> {
  connectionRecovery.cancel();
  lastSyncedFcmToken = null;
  await queryClient.cancelQueries?.();
  await Promise.allSettled([
    authSessionStorageService.clear(),
    useNotificationStore.getState().reset(),
    clearQueryCache(),
    reason === 'logout' || reason === 'logout-all' || reason === 'account-deleted'
      ? notificationService.cleanup()
      : Promise.resolve(),
  ]);
  queryClient.clear();
  useAuthStore.getState().setAnonymous();
}

async function refreshSession(): Promise<string> {
  const tokens = await authSessionStorageService.tokens.read();
  if (!tokens?.refreshToken) {
    await invalidateSession('missing-refresh-token');
    throw new Error('Missing refresh token.');
  }

  const refreshed = await authApi.refresh({ refreshToken: tokens.refreshToken });
  const session = await persistRotatedSession(refreshed);
  return session.accessToken;
}

async function refreshAccessToken(): Promise<string> {
  return refreshSession();
}

async function refreshAccountPermissions(
  options: { force?: boolean } = {},
): Promise<void> {
  const state = useAuthStore.getState();
  if (
    !state.accessToken ||
    (state.status !== 'authenticated' && state.status !== 'selecting-context')
  ) {
    return;
  }
  if (
    !options.force &&
    state.lastVerifiedAt !== null &&
    Date.now() - state.lastVerifiedAt < PERMISSION_SYNC_COOLDOWN_MS
  ) {
    return;
  }
  if (refreshingPermissions) return refreshingPermissions;

  refreshingPermissions = (async () => {
    try {
      const token = authStore.getAccessToken();
      if (!token) return;
      const account = await authApi.getAccount();
      await applyAndPersist(account, token);
    } catch {
      // Background permission sync fails softly; 401 is handled by httpClient.
    } finally {
      refreshingPermissions = null;
    }
  })();

  return refreshingPermissions;
}

export const authSessionService = {
  persistPersonFaceImage,
  refreshAccountPermissions,
  configureHttp(): () => void {
    return configureAuthHttp({
      getAccessToken: authStore.getAccessToken,
      refreshAccessToken,
      invalidateSession: () => invalidateSession('refresh-rejected'),
      onAccessDenied: () => {
        void refreshAccountPermissions({ force: true });
      },
    });
  },

  async bootstrap(): Promise<void> {
    useAuthStore.getState().setBootstrapping();
    let tokens: Awaited<ReturnType<typeof authSessionStorageService.tokens.read>> = null;
    let snapshot: Awaited<ReturnType<typeof authSessionStorageService.snapshot.read>> = null;
    try {
      await authSessionStorageService.migrateLegacyKeys();
      [tokens, snapshot] = await Promise.all([
        authSessionStorageService.tokens.read(),
        authSessionStorageService.snapshot.read(),
      ]);

      if (!tokens) {
        await authSessionStorageService.snapshot.clear();
        useAuthStore.getState().setAnonymous();
        return;
      }

      if (isAccessTokenUsable(tokens.accessToken) && snapshot) {
        useAuthStore.getState().hydrate(tokens.accessToken, snapshot);
      }

      if (!isAccessTokenUsable(tokens.accessToken)) {
        await refreshSession();
      } else {
        const account = await authApi.getAccount();
        await applyAndPersist(account, tokens.accessToken);
      }

      void syncFcm().catch(() => undefined);
    } catch (error: unknown) {
      if (isNetworkFailure(error) && tokens && snapshot) {
        // Offline start: trust the stored session for READING only. Writes stay
        // blocked until the server confirms it (verifyOfflineSession).
        useAuthStore.getState().hydrate(tokens.accessToken, snapshot);
        if (useAuthStore.getState().status === 'authenticated') {
          useAuthStore.getState().setOfflineSession(true);
          return;
        }
      }
      if (!isAxiosError(error) || !error.response) {
        useAuthStore
          .getState()
          .setRecoverableError(
            'Không thể xác minh phiên đăng nhập. Vui lòng kiểm tra kết nối mạng.',
          );
        return;
      }

      if (useAuthStore.getState().status !== 'anonymous') {
        await invalidateSession('refresh-rejected');
      }
    }
  },

  /**
   * Confirms an offline-opened session once the network is back. 401/403 ends the
   * session; a network failure keeps it read-only. Never uses cached permissions
   * to authorize anything: the server decides on every request.
   */
  verifyOfflineSession(): Promise<void> {
    if (!useAuthStore.getState().offlineSession) return Promise.resolve();
    if (verifyingOfflineSession) return verifyingOfflineSession;

    verifyingOfflineSession = (async () => {
      try {
        const tokens = await authSessionStorageService.tokens.read();
        if (!tokens?.refreshToken) {
          await invalidateSession('missing-refresh-token');
          return;
        }
        if (!isAccessTokenUsable(tokens.accessToken)) {
          await refreshSession();
        } else {
          const account = await authApi.getAccount();
          await applyAndPersist(account, tokens.accessToken);
        }
        void queryClient.refetchQueries({ type: 'active', stale: true });
        void syncFcm().catch(() => undefined);
      } catch (error: unknown) {
        if (isAxiosError(error) && error.response?.status === 401) {
          await invalidateSession('refresh-rejected');
        }
      } finally {
        verifyingOfflineSession = null;
      }
    })();
    return verifyingOfflineSession;
  },

  async recoverSession(): Promise<VerifySessionOutcome> {
    const state = useAuthStore.getState();
    if (state.status === 'anonymous' || state.status === 'bootstrapping') {
      return 'auth-invalid';
    }

    if (state.offlineSession) {
      await authSessionService.verifyOfflineSession();
      const next = useAuthStore.getState();
      if (next.status === 'anonymous') return 'auth-invalid';
      return next.offlineSession ? 'retry' : 'verified';
    }

    try {
      const tokens = await authSessionStorageService.tokens.read();
      if (!tokens?.refreshToken) {
        await invalidateSession('missing-refresh-token');
        return 'auth-invalid';
      }
      if (!isAccessTokenUsable(tokens.accessToken)) {
        await refreshSession();
      } else {
        const account = await authApi.getAccount();
        await applyAndPersist(account, tokens.accessToken);
      }
      return 'verified';
    } catch (error: unknown) {
      if (isAxiosError(error)) {
        const status = error.response?.status;
        if (status === 401) {
          await invalidateSession('refresh-rejected');
          return 'auth-invalid';
        }
        if (status === 403) {
          // 403 on account/capability check is not a revoked session.
          return 'verified';
        }
      }
      return 'retry';
    }
  },

  async login(input: Pick<LoginRequest, 'phoneNumber' | 'password'>): Promise<AuthResponse> {
    const idDevice = await getInstallationId();
    const response = await authApi.login({
      ...input,
      idDevice,
      platform: notificationService.platform,
    });
    lastSyncedFcmToken = null;
    return persistRotatedSession(response);
  },

  async selectTenant(request: SelectTenantRequest): Promise<AuthResponse> {
    connectionRecovery.cancel();
    const previous = useAuthStore.getState();
    const previousScope = buildTenantCacheScope(
      previous.activeTenant?.tenantId ?? null,
      previous.user?.userId ?? null,
    );
    await queryClient.cancelQueries();
    const response = await authApi.selectTenant(request);
    const tokens = await authSessionStorageService.tokens.read();
    const accessToken = response.accessToken;
    if (!tokens || !accessToken) {
      await invalidateSession('missing-refresh-token');
      throw new Error('The tenant response did not contain an access token.');
    }

    await authSessionStorageService.tokens.write({
      accessToken,
      refreshToken: tokens.refreshToken,
    });
    await applyAndPersist(response, accessToken);
    queryClient.clear();
    if (previousScope) await deleteQueryCacheByScope(previousScope);
    await useNotificationStore.getState().reset();
    lastSyncedFcmToken = null;
    void syncFcm().catch(() => undefined);
    return response;
  },

  async switchContext(request: SwitchContextRequest): Promise<AuthResponse> {
    connectionRecovery.cancel();
    const previous = useAuthStore.getState();
    const previousScope = buildPersonCacheScope(
      previous.activeTenant?.tenantId ?? null,
      previous.user?.userId ?? null,
      previous.activeContext?.personId ?? null,
    );
    await queryClient.cancelQueries?.();
    const response = await authApi.switchContext(request);
    const tokens = await authSessionStorageService.tokens.read();
    const accessToken = response.accessToken;
    if (!tokens || !accessToken) {
      await invalidateSession('missing-refresh-token');
      throw new Error('The context response did not contain an access token.');
    }

    await authSessionStorageService.tokens.write({
      accessToken,
      refreshToken: tokens.refreshToken,
    });
    await applyAndPersist(response, accessToken);
    queryClient.clear();
    if (previousScope) await deleteQueryCacheByScope(previousScope);
    return response;
  },

  async logout(): Promise<void> {
    const tokens = await authSessionStorageService.tokens.read();
    try {
      if (tokens?.refreshToken) {
        await authApi.logout({ refreshToken: tokens.refreshToken });
      }
    } finally {
      await invalidateSession('logout');
    }
  },

  async logoutAll(): Promise<void> {
    try {
      await authApi.logoutAll();
    } finally {
      await invalidateSession('logout-all');
    }
  },

  syncFcm,
  invalidateSession,
};
