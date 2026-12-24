import Constants, { AppOwnership } from "expo-constants";
import { PermissionsAndroid, Platform } from "react-native";

import type { NotificationService } from "./notification.types";

type FirebaseMessaging = typeof import("@react-native-firebase/messaging");
type FirebaseMessagingRuntime = {
  api: FirebaseMessaging;
  instance: ReturnType<FirebaseMessaging["getMessaging"]>;
};

const ANDROID_NOTIFICATION_CHANNEL = "general";

type ExpoNotifications = typeof import("expo-notifications");

function getNotifications(): ExpoNotifications | null {
  try {
    // Older installed builds do not contain this optional native module.
    return require("expo-notifications") as ExpoNotifications;
  } catch {
    return null;
  }
}

const notifications = getNotifications();

notifications?.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function ensureAndroidNotificationChannel(): Promise<void> {
  if (Platform.OS !== "android" || !notifications) return;
  // Omit `sound` to use Android's default system notification sound.
  // Passing a string (even 'default') tells expo-notifications to look up a custom raw resource.
  await notifications.setNotificationChannelAsync(
    ANDROID_NOTIFICATION_CHANNEL,
    {
      name: "Thông báo chung",
      importance: notifications.AndroidImportance.HIGH,
    },
  );
}

/** Expo Go does not embed React Native Firebase native modules. */
function getFirebaseMessaging(): FirebaseMessagingRuntime | null {
  if (Constants.appOwnership === AppOwnership.Expo) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- defer a native-only module until a compatible runtime is confirmed.
    const api =
      require("@react-native-firebase/messaging") as FirebaseMessaging;
    return { api, instance: api.getMessaging() };
  } catch {
    // The JavaScript package can be bundled even when native Firebase is not
    // configured. Treat both cases as an unavailable notification capability.
    return null;
  }
}

async function hasNotificationPermission(): Promise<boolean> {
  const messaging = getFirebaseMessaging();
  if (!messaging) return false;

  if (Platform.OS === "android") {
    if (Platform.Version < 33) return true;
    return PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );
  }
  const status = await messaging.api.hasPermission(messaging.instance);
  return (
    status === messaging.api.AuthorizationStatus.AUTHORIZED ||
    status === messaging.api.AuthorizationStatus.PROVISIONAL
  );
}

async function requestNotificationPermission(): Promise<boolean> {
  const messaging = getFirebaseMessaging();
  if (!messaging) return false;

  if (Platform.OS === "android") {
    if (Platform.Version < 33) return true;
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );
    return result === PermissionsAndroid.RESULTS.GRANTED;
  }
  const status = await messaging.api.requestPermission(messaging.instance);
  return (
    status === messaging.api.AuthorizationStatus.AUTHORIZED ||
    status === messaging.api.AuthorizationStatus.PROVISIONAL
  );
}

function stringDataOf(
  data: Record<string, unknown> | undefined,
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(data ?? {})) {
    if (typeof value === "string") result[key] = value;
  }
  return result;
}

export const notificationService: NotificationService = {
  platform: Platform.OS === "ios" ? "IOS" : "ANDROID",

  async getToken(options: {
    requestPermission: boolean;
  }): Promise<string | null> {
    if (Platform.OS !== "android") return null;
    const messaging = getFirebaseMessaging();
    if (!messaging) return null;

    const allowed = options.requestPermission
      ? await requestNotificationPermission()
      : await hasNotificationPermission();
    return allowed ? messaging.api.getToken(messaging.instance) : null;
  },

  subscribeToTokenRefresh(listener: (token: string) => void): () => void {
    if (Platform.OS !== "android") return () => undefined;
    const messaging = getFirebaseMessaging();
    return messaging
      ? messaging.api.onTokenRefresh(messaging.instance, listener)
      : () => undefined;
  },

  subscribeToForegroundMessages(listener): () => void {
    const messaging = getFirebaseMessaging();
    if (!messaging) return () => undefined;

    return messaging.api.onMessage(messaging.instance, (message) =>
      listener({
        title:
          typeof message.notification?.title === "string"
            ? message.notification.title
            : typeof message.data?.title === "string"
              ? message.data.title
              : undefined,
        body:
          typeof message.notification?.body === "string"
            ? message.notification.body
            : typeof message.data?.body === "string"
              ? message.data.body
              : undefined,
        type:
          typeof message.data?.type === "string"
            ? message.data.type
            : undefined,
        code:
          typeof message.data?.code === "string"
            ? message.data.code
            : undefined,
        data: stringDataOf(message.data),
      }),
    );
  },

  subscribeToNotificationTap(listener): () => void {
    const cleanups: (() => void)[] = [];
    const messaging = getFirebaseMessaging();
    if (messaging) {
      cleanups.push(
        messaging.api.onNotificationOpenedApp(messaging.instance, (msg) => {
          if (msg.data) listener(msg.data as Record<string, string>);
        }),
      );
      void messaging.api
        .getInitialNotification(messaging.instance)
        .then((msg) => {
          if (msg?.data) listener(msg.data as Record<string, string>);
        });
    }
    if (notifications) {
      const sub = notifications.addNotificationResponseReceivedListener(
        (res) => {
          const data = res.notification.request.content.data;
          if (data && typeof data === "object") {
            listener(data as Record<string, string>);
          }
        },
      );
      cleanups.push(() => sub.remove());
    }
    return () => cleanups.forEach((fn) => fn());
  },

  async presentForegroundNotification(message): Promise<void> {
    if ((!message.title && !message.body) || !notifications) return;
    await ensureAndroidNotificationChannel();
    await notifications.scheduleNotificationAsync({
      content: {
        title: message.title ?? "TaekLink",
        body: message.body ?? "",
        sound: "default",
        ...(Platform.OS === "android"
          ? { channelId: ANDROID_NOTIFICATION_CHANNEL }
          : {}),
        // Full push data so tapping the local notification routes exactly like
        // the original push (type, reference, recipient id, tenant, person).
        data: {
          ...message.data,
          ...(message.type ? { type: message.type } : {}),
        },
      },
      trigger: null,
    });
  },

  async cleanup(): Promise<void> {
    if (Platform.OS !== "android") return;
    const messaging = getFirebaseMessaging();
    if (messaging) await messaging.api.deleteToken(messaging.instance);
  },
};
