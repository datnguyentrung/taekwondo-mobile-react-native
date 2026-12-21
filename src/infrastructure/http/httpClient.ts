import {
  create,
  isAxiosError,
  isCancel,
  type AxiosError,
  type InternalAxiosRequestConfig,
} from 'axios';
import { onlineManager } from '@tanstack/react-query';
import axiosRetry, { exponentialDelay, isNetworkError } from 'axios-retry';

import { env } from '@/config/env';
import {
  connectivity,
  isWriteBlocked,
  needsRecovery,
  OfflineWriteError,
} from '@/infrastructure/query/connectivity';
import { connectionRecovery } from '@/infrastructure/query/connectionRecovery';

type RetriableRequest = InternalAxiosRequestConfig & {
  _authRetried?: boolean;
};

export type AuthHttpRuntime = {
  getAccessToken: () => string | null;
  refreshAccessToken: () => Promise<string>;
  invalidateSession: () => Promise<void>;
  onAccessDenied?: (context: {
    url: string;
    code: string | null;
  }) => void | Promise<void>;
};

export type FeatureFlagHttpRuntime = {
  onVersionHeader?: (version: string) => void;
  onFeatureDisabled?: (featureId: string | null) => void;
};

const FORBIDDEN_SYNC_COOLDOWN_MS = 15_000;

let authRuntime: AuthHttpRuntime | null = null;
let featureFlagRuntime: FeatureFlagHttpRuntime | null = null;
let refreshPromise: Promise<string> | null = null;
let last403SyncAt = 0;

export function configureAuthHttp(runtime: AuthHttpRuntime): () => void {
  authRuntime = runtime;
  last403SyncAt = 0;
  return () => {
    if (authRuntime === runtime) authRuntime = null;
  };
}

export function configureFeatureFlagHttp(
  runtime: FeatureFlagHttpRuntime,
): () => void {
  featureFlagRuntime = runtime;
  return () => {
    if (featureFlagRuntime === runtime) featureFlagRuntime = null;
  };
}

function extractErrorCode(data: unknown): string | null {
  if (typeof data !== 'object' || data === null) {
    return null;
  }
  const record = data as { code?: unknown; errorCode?: unknown };
  if (typeof record.code === 'string') return record.code;
  return typeof record.errorCode === 'string' ? record.errorCode : null;
}

function extractFeatureId(data: unknown): string | null {
  if (typeof data !== 'object' || data === null) {
    return null;
  }
  const record = data as {
    featureId?: unknown;
    details?: { featureId?: unknown };
  };
  if (typeof record.featureId === 'string' && record.featureId.trim()) {
    return record.featureId.trim();
  }
  if (
    typeof record.details?.featureId === 'string' &&
    record.details.featureId.trim()
  ) {
    return record.details.featureId.trim();
  }
  return null;
}

function extractFeatureFlagsVersion(headers: unknown): string | null {
  if (!headers || typeof headers !== 'object') return null;
  const getter = (headers as { get?: (name: string) => unknown }).get;
  if (typeof getter === 'function') {
    const value = getter.call(headers, 'x-feature-flags-version');
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  for (const [key, value] of Object.entries(headers as Record<string, unknown>)) {
    if (key.toLowerCase() === 'x-feature-flags-version') {
      if (typeof value === 'string' && value.trim()) return value.trim();
      if (Array.isArray(value) && typeof value[0] === 'string' && value[0].trim()) {
        return value[0].trim();
      }
    }
  }
  return null;
}

function isFeatureSnapshotRequest(url: string): boolean {
  return url.includes('/activity-features/snapshot');
}

function notifyFeatureFlagHeaders(headers: unknown, url: string): void {
  if (isFeatureSnapshotRequest(url)) return;
  const version = extractFeatureFlagsVersion(headers);
  if (version) {
    featureFlagRuntime?.onVersionHeader?.(version);
  }
}

function isAuthLifecycleRequest(url: string): boolean {
  return (
    url.includes('/auth/mobile/login') ||
    url.includes('/auth/mobile/refresh') ||
    url.includes('/auth/mobile/logout')
  );
}

function getRefreshPromise(runtime: AuthHttpRuntime): Promise<string> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = runtime
    .refreshAccessToken()
    .catch(async (error: unknown) => {
      const status = isAxiosError(error) ? error.response?.status : undefined;
      if (status === 401 || status === 403) {
        await runtime.invalidateSession();
      }
      throw error;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

export const javaApi = create({
  baseURL: env.javaApiUrl,
  timeout: env.apiTimeoutMs,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true',
  },
  paramsSerializer: {
    indexes: null,
  },
});

axiosRetry(javaApi, {
  retries: 3,
  retryDelay: exponentialDelay,
  retryCondition: (error: AxiosError) => {
    const method = error.config?.method?.toLowerCase();
    if (method !== 'get' && method !== 'head') return false;
    // Offline: React Query pauses and resumes; retrying here only burns battery.
    if (!onlineManager.isOnline()) return false;
    const status = error.response?.status;
    return isNetworkError(error) || status === 429 || Boolean(status && status >= 500);
  },
});

javaApi.interceptors.request.use((config) => {
  if (config.data instanceof FormData) {
    config.headers.delete('Content-Type');
  }

  const url = config.url ?? '';
  const method = config.method?.toLowerCase();
  if (
    method !== 'get' &&
    method !== 'head' &&
    !isAuthLifecycleRequest(url) &&
    isWriteBlocked()
  ) {
    // Offline/unverified session is read-only: fail fast instead of queueing a write.
    return Promise.reject(new OfflineWriteError());
  }
  const token = authRuntime?.getAccessToken();
  if (token && !isAuthLifecycleRequest(url)) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

javaApi.interceptors.response.use(
  (response) => {
    const wasDegraded = needsRecovery();
    connectivity.setBackendReachable(true);
    notifyFeatureFlagHeaders(response.headers, response.config?.url ?? '');
    if (wasDegraded && !isAuthLifecycleRequest(response.config?.url ?? '')) {
      void connectionRecovery.trigger('http-response');
    }
    return response;
  },
  async (error: unknown) => {
    if (isAxiosError(error) && !isCancel(error)) {
      // Any HTTP status proves the server answered; only a missing response is a reachability failure.
      const reachable = Boolean(error.response);
      const wasDegraded = needsRecovery();
      connectivity.setBackendReachable(reachable);
      if (!reachable) {
        connectionRecovery.onBackendUnreachable();
      } else if (
        wasDegraded &&
        error.response?.status !== 401 &&
        !isAuthLifecycleRequest(error.config?.url ?? '')
      ) {
        void connectionRecovery.trigger('http-response');
      }
    }
    if (!isAxiosError(error) || !error.config) throw error;

    const request = error.config as RetriableRequest;
    const url = request.url ?? '';
    const runtime = authRuntime;
    const status = error.response?.status;

    if (error.response) {
      notifyFeatureFlagHeaders(error.response.headers, url);
    }

    if (status === 403) {
      const code = extractErrorCode(error.response?.data);
      if (__DEV__) {
        console.warn('[AUTHZ] http_403', { url, code });
      }
      if (code === 'FEATURE_DISABLED' && !isFeatureSnapshotRequest(url)) {
        featureFlagRuntime?.onFeatureDisabled?.(
          extractFeatureId(error.response?.data),
        );
        throw error;
      }
      if (
        code === 'ACCESS_DENIED' &&
        !isAuthLifecycleRequest(url) &&
        runtime?.onAccessDenied
      ) {
        const now = Date.now();
        if (now - last403SyncAt >= FORBIDDEN_SYNC_COOLDOWN_MS) {
          last403SyncAt = now;
          void Promise.resolve(runtime.onAccessDenied({ url, code })).catch(
            () => undefined,
          );
        }
      }
      throw error;
    }

    if (
      status !== 401 ||
      request._authRetried ||
      isAuthLifecycleRequest(url) ||
      !runtime
    ) {
      throw error;
    }

    request._authRetried = true;
    const accessToken = await getRefreshPromise(runtime);
    request.headers.set('Authorization', `Bearer ${accessToken}`);
    return javaApi(request);
  },
);
