import { useCallback, useEffect, useRef } from 'react';
import { Alert, AppState } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';

import {
  decidePushTap,
  pushTapQueue,
  type PushTapData,
} from '@/features/notification/navigation/pushNavigation';
import { useNotificationStore } from '@/features/notification/store/notification.store';
import { syncFeatureFlags } from '@/features/activities/featureFlags';
import {
  connectivity,
  needsRecovery,
  useConnectivity,
} from '@/infrastructure/query/connectivity';
import { connectionRecovery } from '@/infrastructure/query/connectionRecovery';
import { invalidateEntity } from '@/infrastructure/query/invalidateEntity';
import { notificationService } from '@/infrastructure/notifications/notificationService';

import { authSessionService } from '../services/authSessionService';
import { useAuthStore } from '../store/auth.store';

export function useAuthenticationRuntime(): void {
  const router = useRouter();
  const queryClient = useQueryClient();
  const status = useAuthStore((state) => state.status);
  const activePersonId = useAuthStore(
    (state) => state.activeContext?.personId ?? null,
  );
  const activeTenantId = useAuthStore(
    (state) => state.activeTenant?.tenantId ?? null,
  );
  const offlineSession = useAuthStore((state) => state.offlineSession);
  const { deviceOnline } = useConnectivity();
  const routerRef = useRef(router);
  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  // Configure unified connection & session recovery coordinator once.
  useEffect(() => {
    return connectionRecovery.configure({
      hasSession: () => {
        const s = useAuthStore.getState().status;
        return s === 'authenticated' || s === 'selecting-context' || s === 'selecting-tenant';
      },
      verifySession: () => authSessionService.recoverSession(),
      syncCapabilities: () =>
        syncFeatureFlags({ force: true, reason: 'reconnect' }).then(() => undefined),
      refetchActiveQueries: async () => {
        await queryClient.refetchQueries({
          type: 'active',
          predicate: (query) =>
            query.state.status === 'error' ||
            query.state.fetchStatus === 'paused' ||
            query.isStale(),
        });
      },
    });
  }, [queryClient]);

  // Back online with a session opened from the snapshot: confirm it through the coordinator.
  useEffect(() => {
    if (offlineSession && deviceOnline) {
      void connectionRecovery.trigger('network-restored');
    }
  }, [deviceOnline, offlineSession]);

  /** Routes one tapped push; only called while authenticated. */
  const openPushTap = useCallback((data: PushTapData) => {
    if (pushTapQueue.isDuplicate(data)) return;
    const decision = decidePushTap(data, {
      activeTenantId: useAuthStore.getState().activeTenant?.tenantId ?? null,
      activePersonId: useAuthStore.getState().activeContext?.personId ?? null,
    });
    if (decision.kind === 'ignore') return;
    // tenant-mismatch lands on the current tenant's inbox, never on the
    // other tenant's announcement.
    routerRef.current.push(decision.href);
  }, []);

  const flushPendingTaps = useCallback(() => {
    if (useAuthStore.getState().status !== 'authenticated') return;
    for (const data of pushTapQueue.drain()) openPushTap(data);
  }, [openPushTap]);

  useEffect(() => {
    const disposeHttp = authSessionService.configureHttp();
    void authSessionService.bootstrap();
    return disposeHttp;
  }, []);

  useEffect(() => {
    if (status !== 'authenticated' && status !== 'selecting-context') {
      return undefined;
    }

    void authSessionService.syncFcm({ requestPermission: true }).catch(() => undefined);
    const unsubscribeToken = notificationService.platform === 'ANDROID'
      ? notificationService.subscribeToTokenRefresh((token) => {
          void authSessionService.syncFcm({ token }).catch(() => undefined);
        })
      : () => undefined;
    const unsubscribeMessages =
      notificationService.subscribeToForegroundMessages((message) => {
        if (message.type === 'PASSWORD_RESET_CODE' && message.code) {
          Alert.alert('Mã đặt lại mật khẩu', `Mã OTP của bạn là ${message.code}. Mã có hiệu lực trong 5 phút.`);
          return;
        }
        void notificationService.presentForegroundNotification(message);
        useNotificationStore.getState().incrementUnread();
        void invalidateEntity(queryClient, ['notifications']);
      });

    return () => {
      unsubscribeToken();
      unsubscribeMessages();
    };
  }, [status]);

  // Tap listener: registered ONCE for the runtime lifetime (not per auth
  // status) so a cold-start tap is never missed and never registered twice.
  // Taps before the session is ready wait in the queue and replay below.
  useEffect(() => {
    const unsubscribeTap = notificationService.subscribeToNotificationTap
      ? notificationService.subscribeToNotificationTap((data) => {
          pushTapQueue.enqueue(data);
          flushPendingTaps();
        })
      : () => undefined;
    return unsubscribeTap;
  }, [flushPendingTaps]);

  // Replay queued taps once authenticated; a tenant switch re-evaluates them
  // against the NEW active tenant (mismatching pushes go to the inbox).
  useEffect(() => {
    // Queue entries expire after 5 minutes; a stale or foreign recipient id
    // can only 404 on the inbox endpoint, never expose other data.
    if (status === 'authenticated') flushPendingTaps();
  }, [activeTenantId, flushPendingTaps, status]);

  useEffect(() => {
    if (status !== 'authenticated') return;
    void useNotificationStore
      .getState()
      .fetchUnreadCount({ personId: activePersonId });
  }, [activePersonId, status]);

  useEffect(() => {
    if (status !== 'authenticated' && status !== 'selecting-context') {
      return undefined;
    }

    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void authSessionService.syncFcm().catch(() => undefined);
        if (connectivity.getSnapshot().deviceOnline) {
          if (needsRecovery()) {
            void connectionRecovery.trigger('app-foreground');
          } else {
            void authSessionService.refreshAccountPermissions().catch(() => undefined);
          }
        }
      }
    });
    return () => subscription.remove();
  }, [status]);
}
