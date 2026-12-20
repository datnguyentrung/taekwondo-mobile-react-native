import {
  connectivity,
  getConnectivityMode,
  isOfflineWriteError,
  isWriteBlocked,
  OfflineWriteError,
} from './connectivity';

describe('connectivity', () => {
  beforeEach(() => connectivity.reset());

  it('is online by default and allows writes', () => {
    expect(getConnectivityMode()).toBe('online');
    expect(isWriteBlocked()).toBe(false);
  });

  it('blocks writes when the device is offline', () => {
    connectivity.setDeviceOnline(false);
    expect(getConnectivityMode()).toBe('offline');
    expect(isWriteBlocked()).toBe(true);
  });

  it('blocks writes for an unverified (offline-opened) session until confirmed', () => {
    connectivity.setSessionVerified(false);
    expect(getConnectivityMode()).toBe('unverified-session');
    expect(isWriteBlocked()).toBe(true);
    connectivity.setSessionVerified(true);
    expect(isWriteBlocked()).toBe(false);
  });

  it('reports an unreachable backend without blocking writes', () => {
    connectivity.setBackendReachable(false);
    expect(getConnectivityMode()).toBe('backend-unreachable');
    expect(isWriteBlocked()).toBe(false);
  });

  it('regaining the network clears the unreachable verdict', () => {
    connectivity.setBackendReachable(false);
    connectivity.setDeviceOnline(false);
    connectivity.setDeviceOnline(true);
    expect(getConnectivityMode()).toBe('online');
  });

  it('notifies subscribers only on change', () => {
    const listener = jest.fn();
    const off = connectivity.subscribe(listener);
    connectivity.setDeviceOnline(true);
    connectivity.setDeviceOnline(false);
    off();
    connectivity.setDeviceOnline(true);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('identifies OfflineWriteError', () => {
    expect(isOfflineWriteError(new OfflineWriteError())).toBe(true);
    expect(isOfflineWriteError(new Error('x'))).toBe(false);
  });
});
