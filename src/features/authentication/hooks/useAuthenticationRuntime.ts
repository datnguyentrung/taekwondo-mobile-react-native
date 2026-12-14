import { useEffect } from 'react';
import { Alert, AppState } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';

import { resolveNotificationHref } from '@/features/notification/navigation/notificationNavigationRegistry';
import { useNotificationStore } from '@/features/notification/store/notification.store';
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
        void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      });
    const unsubscribeTap = notificationService.subscribeToNotificationTap
      ? notificationService.subscribeToNotificationTap((data) => {
          if (useAuthStore.getState().status !== 'authenticated') return;
          const href = resolveNotificationHref({
            referenceType: data.referenceType ?? null,
            referenceId: data.referenceId ?? null,
            payload: data.payload ?? JSON.stringify(data),
          });
          if (href) {
            router.push(href);
          }
        })
      : () => undefined;

    return () => {
      unsubscribeToken();
      unsubscribeMessages();
      unsubscribeTap();
    };
  }, [status]);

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
      }
    });
    return () => subscription.remove();
  }, [status]);
}
