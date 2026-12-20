import type { Href } from "expo-router";

import { useAuthStore } from "@/features/authentication/store/auth.store";
import { canAny, Permission, type PermissionValue } from "@/features/authorization";

import { resolveNotificationHref } from "./notificationNavigationRegistry";

/** FCM / local-notification `data` map (all string values). */
export type PushTapData = Record<string, string | undefined>;

export type PushTapContext = {
  /** Tenant the signed-in user is currently working in. */
  activeTenantId: string | null;
  /** Person (child/self) context currently active, when known. */
  activePersonId?: string | null;
  /** Permissions held by the signed-in user (falls back to auth store when omitted). */
  permissions?: readonly PermissionValue[];
};

export type PushTapDecision =
  | { kind: "navigate"; href: Href; key: string | null }
  /** The push belongs to another tenant: never open its data here. */
  | { kind: "tenant-mismatch"; href: Href; key: string | null }
  | { kind: "ignore" };

export const NOTIFICATION_INBOX_HREF = "/(app)/notifications" as Href;

function read(data: PushTapData, key: string): string | null {
  const value = data[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export function isAnnouncementPush(data: PushTapData): boolean {
  return data.type === "ANNOUNCEMENT" || data.referenceType === "ANNOUNCEMENT";
}

function requiredPermissionsForNotificationHref(
  href: Href,
): readonly PermissionValue[] {
  const path = typeof href === "string" ? href : href.pathname;
  if (path.startsWith("/(app)/class-sessions/") && path.endsWith("/trial-students")) {
    return [Permission.TRIAL_REGISTRATION_READ];
  }
  if (path.startsWith("/(app)/class-sessions/")) {
    return [Permission.CLASS_SESSION_READ];
  }
  if (path.startsWith("/(app)/courses/")) {
    return [Permission.COURSE_READ];
  }
  if (path === "/(app)/history/student") {
    return [Permission.SESSION_ATTENDANCE_READ];
  }
  if (path === "/(app)/history/coach") {
    return [Permission.COACH_TIMESHEET_READ];
  }
  if (path === "/(app)/history/trial") {
    return [Permission.TRIAL_REGISTRATION_READ];
  }
  if (path === "/(app)/admin/leave-requests") {
    return [Permission.LEAVE_REQUEST_REVIEW];
  }
  if (path.startsWith("/(app)/admin/student-enrollment-schedules/")) {
    return [Permission.STUDENT_ENROLLMENT_READ];
  }
  if (path === "/(app)/account/wallet/pending-requests") {
    return [Permission.WALLET_TOP_UP_REQUEST_READ, Permission.WALLET_READ];
  }
  if (path === "/(app)/account/wallet/transactions") {
    return [Permission.WALLET_TRANSACTION_READ, Permission.WALLET_READ];
  }
  if (path === "/(app)/account/wallet") {
    return [Permission.WALLET_READ];
  }
  if (path.startsWith("/(app)/marketing/content")) {
    return [Permission.MARKETING_CONTENT_READ];
  }
  if (path.startsWith("/(app)/marketing/groups")) {
    return [Permission.MARKETING_TEAM_READ];
  }
  if (path.startsWith("/(app)/marketing/leads")) {
    return [Permission.LEAD_READ];
  }
  if (path.startsWith("/(app)/marketing/social-accounts")) {
    return [Permission.MARKETING_SOCIAL_ACCOUNT_READ];
  }
  if (path === "/(app)/marketing") {
    return [Permission.MARKETING_DASHBOARD_READ];
  }
  return [];
}

/**
 * Pure decision for a tapped push. Enforces tenant, person-context, and
 * destination route permissions for all notification types.
 */
export function decidePushTap(
  data: PushTapData,
  context: PushTapContext,
): PushTapDecision {
  const isAnnouncement = isAnnouncementPush(data);
  const recipientId = isAnnouncement
    ? (read(data, "notificationRecipientId") ?? read(data, "recipientId"))
    : read(data, "notificationRecipientId");

  const pushTenantId = read(data, "tenantId");
  const tenantMismatch =
    pushTenantId !== null &&
    (context.activeTenantId === null || pushTenantId !== context.activeTenantId);
  if (tenantMismatch) {
    return { kind: "tenant-mismatch", href: NOTIFICATION_INBOX_HREF, key: recipientId };
  }

  // The row belongs to another person context (e.g. a sibling): never open
  // it under the active one. Pushes without contextPersonId fall through.
  const pushPersonId = read(data, "contextPersonId");
  if (
    pushPersonId !== null &&
    context.activePersonId != null &&
    pushPersonId !== context.activePersonId
  ) {
    return { kind: "navigate", href: NOTIFICATION_INBOX_HREF, key: recipientId };
  }

  if (isAnnouncement) {
    if (!recipientId) {
      return { kind: "navigate", href: NOTIFICATION_INBOX_HREF, key: null };
    }
    return {
      kind: "navigate",
      href: `/(app)/notifications/${recipientId}` as Href,
      key: recipientId,
    };
  }

  const href = resolveNotificationHref({
    referenceType: data.referenceType ?? null,
    referenceId: data.referenceId ?? null,
    payload: data.payload ?? JSON.stringify(data),
  });
  if (!href) {
    return { kind: "ignore" };
  }

  const required = requiredPermissionsForNotificationHref(href);
  if (required.length > 0) {
    const permissions =
      context.permissions ?? useAuthStore.getState().user?.permissions;
    if (!canAny(permissions, required)) {
      return { kind: "navigate", href: NOTIFICATION_INBOX_HREF, key: recipientId };
    }
  }

  return { kind: "navigate", href, key: recipientId };
}

/**
 * Taps that arrive before the session is ready (cold start from a push, or
 * while tenant/context selection is pending) wait here and replay once the
 * user is authenticated. Bounded, expiring and de-duplicated.
 */
const MAX_PENDING = 5;
const PENDING_TTL_MS = 5 * 60 * 1000;
const DUPLICATE_WINDOW_MS = 5 * 1000;

type PendingTap = { data: PushTapData; at: number };

export function createPushTapQueue(now: () => number = Date.now) {
  let pending: PendingTap[] = [];
  const recentKeys = new Map<string, number>();

  const keyOf = (data: PushTapData) =>
    read(data, "notificationRecipientId") ??
    read(data, "recipientId") ??
    read(data, "notificationId");

  return {
    enqueue(data: PushTapData): void {
      const key = keyOf(data);
      if (key && pending.some((item) => keyOf(item.data) === key)) return;
      pending = [...pending, { data, at: now() }].slice(-MAX_PENDING);
    },
    /** Returns live taps in arrival order and empties the queue. */
    drain(): PushTapData[] {
      const cutoff = now() - PENDING_TTL_MS;
      const live = pending.filter((item) => item.at >= cutoff);
      pending = [];
      return live.map((item) => item.data);
    },
    /**
     * True when the same push was already handled a moment ago (Firebase and
     * expo-notifications can both report one tap).
     */
    isDuplicate(data: PushTapData): boolean {
      const key = keyOf(data);
      if (!key) return false;
      const at = now();
      for (const [stored, time] of recentKeys) {
        if (at - time > DUPLICATE_WINDOW_MS) recentKeys.delete(stored);
      }
      if (recentKeys.has(key)) return true;
      recentKeys.set(key, at);
      return false;
    },
    clear(): void {
      pending = [];
      recentKeys.clear();
    },
    get size(): number {
      return pending.length;
    },
  };
}

export type PushTapQueue = ReturnType<typeof createPushTapQueue>;

/** App-wide singleton used by the authentication runtime. */
export const pushTapQueue: PushTapQueue = createPushTapQueue();
