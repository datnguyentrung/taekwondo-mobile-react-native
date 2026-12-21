import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { connectivity, getConnectivityMode, isWriteBlocked } from './connectivity';
import { connectionRecovery, type ConnectionRecoveryDeps } from './connectionRecovery';
import { ConnectivityBanner } from '@/shared/ui/ConnectivityBanner';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  SafeAreaInsetsContext: { Provider: ({ children }: { children: React.ReactNode }) => children },
}));

jest.mock('@/shared/hooks/useTheme', () => ({
  useTheme: () => ({
    warningSoft: '#FEF3C7',
    successSoft: '#DCFCE7',
    primary: '#D71113',
  }),
}));

function flushMicrotasks(): Promise<void> {
  return Promise.resolve().then(() => Promise.resolve());
}

describe('P3c Hybrid Automatic Connection & Session Recovery (E2E)', () => {
  let verifySession: jest.Mock;
  let syncCapabilities: jest.Mock;
  let refetchActiveQueries: jest.Mock;
  let hasSession: jest.Mock;
  let cleanup: (() => void) | null = null;

  beforeEach(() => {
    jest.useFakeTimers();
    connectivity.reset();
    connectionRecovery.reset();

    hasSession = jest.fn(() => true);
    verifySession = jest.fn().mockResolvedValue('verified');
    syncCapabilities = jest.fn().mockResolvedValue(undefined);
    refetchActiveQueries = jest.fn().mockResolvedValue(undefined);

    const deps: ConnectionRecoveryDeps = {
      hasSession,
      verifySession,
      syncCapabilities,
      refetchActiveQueries,
    };
    cleanup = connectionRecovery.configure(deps);
  });

  afterEach(() => {
    cleanup?.();
    connectionRecovery.reset();
    connectivity.reset();
    jest.useRealTimers();
  });

  it('1. recovers automatically via exponential backoff when backend comes up without Wi-Fi toggle', async () => {
    connectivity.setSessionVerified(false);
    verifySession
      .mockResolvedValueOnce('retry')
      .mockResolvedValueOnce('retry')
      .mockImplementationOnce(async () => {
        connectivity.setSessionVerified(true);
        return 'verified';
      });

    // Initial trigger fails (backend still down)
    await connectionRecovery.trigger('network-restored');
    expect(verifySession).toHaveBeenCalledTimes(1);
    expect(isWriteBlocked()).toBe(true);

    // 2s (±20% jitter -> <= 2400ms) -> 2nd attempt
    await jest.advanceTimersByTimeAsync(2_500);
    await flushMicrotasks();
    expect(verifySession).toHaveBeenCalledTimes(2);
    expect(isWriteBlocked()).toBe(true);

    // 4s (±20% jitter -> <= 4800ms) -> 3rd attempt succeeds
    await jest.advanceTimersByTimeAsync(4_900);
    await flushMicrotasks();
    expect(verifySession).toHaveBeenCalledTimes(3);
    expect(getConnectivityMode()).toBe('reconnected');
    expect(isWriteBlocked()).toBe(false);
    expect(syncCapabilities).toHaveBeenCalledTimes(1);
    expect(refetchActiveQueries).toHaveBeenCalledTimes(1);

    // Reconnected banner auto-hides after 2.5s
    await jest.advanceTimersByTimeAsync(2_600);
    expect(getConnectivityMode()).toBe('online');
  });

  it('2. recovers when backend becomes unreachable mid-session and then recovers', async () => {
    connectivity.setBackendReachable(false);
    connectionRecovery.onBackendUnreachable();
    expect(getConnectivityMode()).toBe('backend-unreachable');

    // Immediate 0ms first retry fires and succeeds
    await jest.advanceTimersByTimeAsync(10);
    await flushMicrotasks();
    expect(verifySession).toHaveBeenCalledTimes(1);
    expect(getConnectivityMode()).toBe('reconnected');
  });

  it('3. pauses retries when device goes offline and recovers immediately when network returns', async () => {
    connectivity.setSessionVerified(false);
    verifySession.mockResolvedValueOnce('retry');

    await connectionRecovery.trigger('network-restored');
    expect(verifySession).toHaveBeenCalledTimes(1);

    // Device loses internet: pending retry must be cancelled
    connectivity.setDeviceOnline(false);
    connectionRecovery.onDeviceOnlineChanged(false);
    expect(getConnectivityMode()).toBe('offline');

    await jest.advanceTimersByTimeAsync(10_000);
    expect(verifySession).toHaveBeenCalledTimes(1);

    // Network restored: immediate recovery
    verifySession.mockImplementationOnce(async () => {
      connectivity.setSessionVerified(true);
      return 'verified';
    });
    connectivity.setDeviceOnline(true);
    connectionRecovery.onDeviceOnlineChanged(true);
    await flushMicrotasks();
    expect(verifySession).toHaveBeenCalledTimes(2);
    expect(getConnectivityMode()).toBe('reconnected');
  });

  it('4. pauses retries in background and recovers when returning to foreground', async () => {
    connectivity.setSessionVerified(false);
    verifySession.mockResolvedValueOnce('retry');
    await connectionRecovery.trigger('network-restored');

    // App goes to background
    connectionRecovery.setAppActive(false);
    await jest.advanceTimersByTimeAsync(10_000);
    expect(verifySession).toHaveBeenCalledTimes(1);

    // App returns to foreground after backend recovered
    verifySession.mockImplementationOnce(async () => {
      connectivity.setSessionVerified(true);
      return 'verified';
    });
    connectionRecovery.setAppActive(true);
    await flushMicrotasks();
    expect(verifySession).toHaveBeenCalledTimes(2);
    expect(getConnectivityMode()).toBe('reconnected');
  });

  it('5. recovers on pull-to-refresh when session is unverified', async () => {
    connectivity.setSessionVerified(false);
    verifySession.mockImplementationOnce(async () => {
      connectivity.setSessionVerified(true);
      return 'verified';
    });

    const ok = await connectionRecovery.trigger('pull-to-refresh');
    expect(ok).toBe(true);
    expect(verifySession).toHaveBeenCalledTimes(1);
    expect(isWriteBlocked()).toBe(false);
  });

  it('6. deduplicates concurrent recovery triggers into a single-flight request', async () => {
    connectivity.setSessionVerified(false);
    let resolveVerify!: (v: 'verified') => void;
    verifySession.mockImplementationOnce(
      () =>
        new Promise<'verified'>((resolve) => {
          resolveVerify = resolve;
        }),
    );

    const p1 = connectionRecovery.trigger('network-restored');
    const p2 = connectionRecovery.trigger('app-foreground');
    const p3 = connectionRecovery.trigger('http-response');
    const p4 = connectionRecovery.trigger('manual');

    expect(verifySession).toHaveBeenCalledTimes(1);
    expect(getConnectivityMode()).toBe('reconnecting');

    connectivity.setSessionVerified(true);
    resolveVerify('verified');
    const results = await Promise.all([p1, p2, p3, p4]);
    expect(results).toEqual([true, true, true, true]);
  });

  it('7. stops retrying immediately on auth-invalid (no infinite retry)', async () => {
    connectivity.setSessionVerified(false);
    verifySession.mockResolvedValue('auth-invalid');

    const ok = await connectionRecovery.trigger('network-restored');
    expect(ok).toBe(false);
    expect(verifySession).toHaveBeenCalledTimes(1);

    await jest.advanceTimersByTimeAsync(120_000);
    expect(verifySession).toHaveBeenCalledTimes(1);
  });

  it('8. discards stale in-flight recovery result when cancelled on logout/tenant switch', async () => {
    connectivity.setSessionVerified(false);
    let resolveVerify!: (v: 'verified') => void;
    verifySession.mockImplementationOnce(
      () =>
        new Promise<'verified'>((resolve) => {
          resolveVerify = resolve;
        }),
    );

    const promise = connectionRecovery.trigger('manual');
    connectionRecovery.cancel();
    resolveVerify('verified');

    const result = await promise;
    expect(result).toBe(false);
    expect(syncCapabilities).not.toHaveBeenCalled();
    expect(refetchActiveQueries).not.toHaveBeenCalled();
  });

  it('9. resets backoff after recovery and handles repeated outages cleanly', async () => {
    connectivity.setBackendReachable(false);
    verifySession.mockResolvedValueOnce('retry').mockResolvedValueOnce('verified');

    await connectionRecovery.trigger('manual');
    await jest.advanceTimersByTimeAsync(2_500);
    await flushMicrotasks();
    expect(getConnectivityMode()).toBe('reconnected');
    await jest.advanceTimersByTimeAsync(2_600);
    expect(getConnectivityMode()).toBe('online');

    // Second outage starts fresh from immediate retry
    connectivity.setBackendReachable(false);
    verifySession.mockResolvedValueOnce('verified');
    connectionRecovery.onBackendUnreachable();
    await jest.advanceTimersByTimeAsync(10);
    await flushMicrotasks();
    expect(verifySession).toHaveBeenCalledTimes(3);
  });

  it('10. renders ConnectivityBanner states and triggers manual retry without request storm', async () => {
    const client = new QueryClient();
    const tree = React.createElement(
      QueryClientProvider,
      { client },
      React.createElement(ConnectivityBanner),
    );
    const { getByText, getByTestId, rerender } = await render(tree);

    connectivity.setDeviceOnline(false);
    await rerender(tree);
    expect(getByText('Không có kết nối mạng')).toBeTruthy();

    connectivity.setDeviceOnline(true);
    connectivity.setBackendReachable(false);
    await rerender(tree);
    expect(getByText('Mất kết nối máy chủ. Hệ thống sẽ tự động kết nối lại')).toBeTruthy();

    await fireEvent.press(getByTestId('connectivity-retry-button'));
    expect(verifySession).toHaveBeenCalledTimes(1);
  });
});
