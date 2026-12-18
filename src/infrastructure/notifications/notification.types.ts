export type NotificationPlatform = 'ANDROID' | 'IOS' | 'WEB';
export type ForegroundNotification = {
  title?: string;
  body?: string;
  type?: string;
  code?: string;
  /** Full FCM data map (string values only), kept for tap routing. */
  data?: Record<string, string>;
};

export type NotificationService = {
  platform: NotificationPlatform;
  getToken: (options: { requestPermission: boolean }) => Promise<string | null>;
  subscribeToTokenRefresh: (listener: (token: string) => void) => () => void;
  subscribeToForegroundMessages: (listener: (message: ForegroundNotification) => void) => () => void;
  subscribeToNotificationTap?: (
    listener: (data: Record<string, string>) => void,
  ) => () => void;
  presentForegroundNotification: (message: ForegroundNotification) => Promise<void>;
  cleanup: () => Promise<void>;
};
