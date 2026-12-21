import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';

import { configureAuthHttp, configureFeatureFlagHttp, javaApi } from './httpClient';

function unauthorized(config: InternalAxiosRequestConfig): AxiosError {
  return new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, undefined, {
    data: null,
    status: 401,
    statusText: 'Unauthorized',
    headers: {},
    config,
  });
}

describe('auth HTTP interceptor', () => {
  const originalAdapter = javaApi.defaults.adapter;
  let disposeRuntime: (() => void) | undefined;

  afterEach(() => {
    disposeRuntime?.();
    disposeRuntime = undefined;
    javaApi.defaults.adapter = originalAdapter;
  });

  it('single-flights concurrent refreshes and replays each request once', async () => {
    let refreshCount = 0;
    let accessToken = 'expired-token';
    const invalidateSession = jest.fn().mockResolvedValue(undefined);

    disposeRuntime = configureAuthHttp({
      getAccessToken: () => accessToken,
      refreshAccessToken: async () => {
        refreshCount += 1;
        await Promise.resolve();
        accessToken = 'rotated-token';
        return accessToken;
      },
      invalidateSession,
    });

    javaApi.defaults.adapter = async (config) => {
      const authorization = AxiosHeaders.from(config.headers).get('Authorization');
      if (authorization !== 'Bearer rotated-token') throw unauthorized(config);
      return { data: config.url, status: 200, statusText: 'OK', headers: {}, config };
    };

    const responses = await Promise.all([
      javaApi.get('/protected/a'),
      javaApi.get('/protected/b'),
      javaApi.get('/protected/c'),
    ]);

    expect(refreshCount).toBe(1);
    expect(responses.map((response) => response.data)).toEqual([
      '/protected/a',
      '/protected/b',
      '/protected/c',
    ]);
    expect(invalidateSession).not.toHaveBeenCalled();
  });

  it('invalidates once when refresh is rejected and never refreshes lifecycle calls', async () => {
    const refreshError = unauthorized({
      headers: new AxiosHeaders(),
      method: 'post',
      url: '/auth/mobile/refresh',
    } as InternalAxiosRequestConfig);
    const invalidateSession = jest.fn().mockResolvedValue(undefined);
    const refreshAccessToken = jest.fn().mockRejectedValue(refreshError);

    disposeRuntime = configureAuthHttp({
      getAccessToken: () => 'expired-token',
      refreshAccessToken,
      invalidateSession,
    });
    javaApi.defaults.adapter = async (config) => {
      throw unauthorized(config);
    };

    await expect(javaApi.get('/protected')).rejects.toBe(refreshError);
    expect(refreshAccessToken).toHaveBeenCalledTimes(1);
    expect(invalidateSession).toHaveBeenCalledTimes(1);
    expect(invalidateSession).toHaveBeenCalledWith();

    refreshAccessToken.mockClear();
    await expect(javaApi.post('/auth/mobile/login')).rejects.toBeInstanceOf(AxiosError);
    expect(refreshAccessToken).not.toHaveBeenCalled();
  });

  it('serializes array params as repeated keys for Spring list request params', () => {
    const uri = javaApi.getUri({
      url: '/student-attendances',
      params: { scheduleIds: ['A', 'B'] },
    });

    expect(uri).toContain('scheduleIds=A');
    expect(uri).toContain('scheduleIds=B');
    expect(uri).not.toContain('scheduleIds%5B%5D');
  });

  it('does not keep the JSON content type for FormData bodies', async () => {
    javaApi.defaults.adapter = async (config) => {
      const contentType = AxiosHeaders.from(config.headers).get('Content-Type');
      expect(String(contentType ?? '')).not.toContain('application/json');
      return { data: null, status: 200, statusText: 'OK', headers: {}, config };
    };

    await javaApi.post('/multipart-test', new FormData());
  });
});

describe('offline read-only guard', () => {
  const originalAdapter = javaApi.defaults.adapter;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { connectivity } = require('@/infrastructure/query/connectivity') as typeof import('@/infrastructure/query/connectivity');

  afterEach(() => {
    connectivity.reset();
    javaApi.defaults.adapter = originalAdapter;
  });

  it('rejects writes locally while offline, without hitting the network', async () => {
    const adapter = jest.fn();
    javaApi.defaults.adapter = adapter;
    connectivity.setDeviceOnline(false);

    await expect(javaApi.post('/courses', {})).rejects.toMatchObject({ isOfflineWrite: true });
    expect(adapter).not.toHaveBeenCalled();
  });

  it('rejects writes while the session is unverified but still allows reads', async () => {
    const adapter = jest.fn(async (config: InternalAxiosRequestConfig) => ({
      data: { ok: true }, status: 200, statusText: 'OK', headers: {}, config,
    }));
    javaApi.defaults.adapter = adapter;
    connectivity.setSessionVerified(false);

    await expect(javaApi.delete('/courses/1')).rejects.toMatchObject({ isOfflineWrite: true });
    await expect(javaApi.get('/courses')).resolves.toMatchObject({ status: 200 });
    expect(adapter).toHaveBeenCalledTimes(1);
  });

  it('marks the backend unreachable on a network error and reachable on success', async () => {
    javaApi.defaults.adapter = jest.fn(async (config: InternalAxiosRequestConfig) => {
      throw new AxiosError('Network Error', 'ERR_NETWORK', config);
    });
    await expect(javaApi.get('/x', { 'axios-retry': { retries: 0 } } as never)).rejects.toBeDefined();
    expect(connectivity.getSnapshot().backendReachable).toBe(false);

    javaApi.defaults.adapter = jest.fn(async (config: InternalAxiosRequestConfig) => ({
      data: {}, status: 200, statusText: 'OK', headers: {}, config,
    }));
    await javaApi.get('/x');
    expect(connectivity.getSnapshot().backendReachable).toBe(true);
  });
});

describe('403 ACCESS_DENIED controlled resync', () => {
  const originalAdapter = javaApi.defaults.adapter;
  let disposeRuntime: (() => void) | undefined;

  afterEach(() => {
    disposeRuntime?.();
    disposeRuntime = undefined;
    javaApi.defaults.adapter = originalAdapter;
  });

  function forbidden(config: InternalAxiosRequestConfig, code: string | null): AxiosError {
    return new AxiosError('Forbidden', 'ERR_BAD_REQUEST', config, undefined, {
      data: code ? { code } : null,
      status: 403,
      statusText: 'Forbidden',
      headers: {},
      config,
    });
  }

  it('triggers onAccessDenied at most once per 15s cooldown without retrying or logging out', async () => {
    const refreshAccessToken = jest.fn();
    const invalidateSession = jest.fn();
    const onAccessDenied = jest.fn();

    disposeRuntime = configureAuthHttp({
      getAccessToken: () => 'token',
      refreshAccessToken,
      invalidateSession,
      onAccessDenied,
    });

    const adapter = jest.fn(async (config: InternalAxiosRequestConfig) => {
      throw forbidden(config, 'ACCESS_DENIED');
    });
    javaApi.defaults.adapter = adapter;

    await expect(javaApi.post('/courses', {})).rejects.toMatchObject({ response: { status: 403 } });
    await expect(javaApi.post('/branches', {})).rejects.toMatchObject({ response: { status: 403 } });

    expect(adapter).toHaveBeenCalledTimes(2);
    expect(onAccessDenied).toHaveBeenCalledTimes(1);
    expect(onAccessDenied).toHaveBeenCalledWith({ url: '/courses', code: 'ACCESS_DENIED' });
    expect(refreshAccessToken).not.toHaveBeenCalled();
    expect(invalidateSession).not.toHaveBeenCalled();
  });

  it('does not trigger onAccessDenied for non-ACCESS_DENIED 403 responses', async () => {
    const onAccessDenied = jest.fn();
    disposeRuntime = configureAuthHttp({
      getAccessToken: () => 'token',
      refreshAccessToken: jest.fn(),
      invalidateSession: jest.fn(),
      onAccessDenied,
    });
    javaApi.defaults.adapter = async (config) => {
      throw forbidden(config, 'OTHER_FORBIDDEN');
    };

    await expect(javaApi.post('/courses', {})).rejects.toMatchObject({ response: { status: 403 } });
    expect(onAccessDenied).not.toHaveBeenCalled();
  });
});

describe('feature flag HTTP interceptor', () => {
  const originalAdapter = javaApi.defaults.adapter;
  let disposeFlags: (() => void) | undefined;

  afterEach(() => {
    disposeFlags?.();
    disposeFlags = undefined;
    javaApi.defaults.adapter = originalAdapter;
  });

  it('forwards X-Feature-Flags-Version from non-snapshot responses and ignores /activity-features/snapshot', async () => {
    const onVersionHeader = jest.fn();
    disposeFlags = configureFeatureFlagHttp({ onVersionHeader });

    javaApi.defaults.adapter = async (config) => ({
      data: {},
      status: 200,
      statusText: 'OK',
      headers: { 'X-Feature-Flags-Version': '12' },
      config,
    });

    await javaApi.get('/courses');
    expect(onVersionHeader).toHaveBeenCalledWith('12');

    onVersionHeader.mockClear();
    await javaApi.get('/activity-features/snapshot');
    expect(onVersionHeader).not.toHaveBeenCalled();
  });

  it('notifies onFeatureDisabled with featureId on 403 FEATURE_DISABLED without retrying writes', async () => {
    const onFeatureDisabled = jest.fn();
    const onVersionHeader = jest.fn();
    disposeFlags = configureFeatureFlagHttp({ onFeatureDisabled, onVersionHeader });

    const adapter = jest.fn(async (config: InternalAxiosRequestConfig) => {
      throw new AxiosError('Forbidden', 'ERR_BAD_REQUEST', config, undefined, {
        data: { code: 'FEATURE_DISABLED', featureId: 'sparring' },
        status: 403,
        statusText: 'Forbidden',
        headers: { 'X-Feature-Flags-Version': '15' },
        config,
      });
    });
    javaApi.defaults.adapter = adapter;

    await expect(javaApi.post('/sparring/matches', {})).rejects.toMatchObject({
      response: { status: 403 },
    });

    expect(adapter).toHaveBeenCalledTimes(1);
    expect(onFeatureDisabled).toHaveBeenCalledWith('sparring');
    expect(onVersionHeader).toHaveBeenCalledWith('15');
  });
});
