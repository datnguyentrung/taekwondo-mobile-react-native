import type { Href } from "expo-router";

import type { NotificationRecipientMine } from "../api/notification.dto";

type ParsedPayload = {
  objectPayload: Record<string, unknown> | null;
  arrayPayload: Record<string, unknown>[] | null;
};

export function parseNotificationPayload(raw?: string | null): ParsedPayload {
  if (!raw || !raw.trim()) {
    return { objectPayload: null, arrayPayload: null };
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const items = parsed.filter(
        (item): item is Record<string, unknown> =>
          typeof item === "object" && item !== null,
      );
      return { objectPayload: null, arrayPayload: items };
    }
    if (typeof parsed === "object" && parsed !== null) {
      return {
        objectPayload: parsed as Record<string, unknown>,
        arrayPayload: null,
      };
    }
  } catch {
    return { objectPayload: null, arrayPayload: null };
  }
  return { objectPayload: null, arrayPayload: null };
}

function readStringField(
  obj: Record<string, unknown> | null,
  key: string,
): string | null {
  if (!obj) return null;
  const val = obj[key];
  return typeof val === "string" && val.trim().length > 0 ? val.trim() : null;
}

export function resolveNotificationHref(
  item: Pick<NotificationRecipientMine, "referenceType" | "referenceId" | "payload"> & {
    /**
     * Inbox row id. Only the push/tap router passes it: an announcement then
     * opens its inbox detail by THIS id (never the announcementId). Screens
     * that already show the inbox detail omit it, so no self link is built.
     */
    notificationRecipientId?: string | null;
  },
): Href | null {
  const refType = item.referenceType?.trim();
  if (!refType) return null;

  const { objectPayload, arrayPayload } = parseNotificationPayload(item.payload);
  const refId = item.referenceId?.trim() || null;

  switch (refType) {
    case "CLASS_SESSION":
    case "SESSION_ATTENDANCE":
    case "CLASS_SESSION_REPORT": {
      const sessionId = readStringField(objectPayload, "classSessionId") ?? refId;
      return sessionId ? (`/(app)/class-sessions/${sessionId}` as Href) : null;
    }
    case "TRAINING_SCHEDULE":
      return "/(app)/(tabs)/schedule" as Href;
    case "COURSE_SCHEDULE_CHANGE": {
      const courseId =
        readStringField(objectPayload, "courseId") ??
        (arrayPayload?.[0] ? readStringField(arrayPayload[0], "courseId") : null) ??
        refId;
      return courseId ? (`/(app)/courses/${courseId}/schedules` as Href) : null;
    }
    case "STUDENT_ATTENDANCE_HISTORY":
      return "/(app)/history/student" as Href;
    case "STUDENT_ENROLLMENT": {
      const enrollmentId =
        readStringField(objectPayload, "studentEnrollmentId") ?? refId;
      return enrollmentId
        ? (`/(app)/account/courses/${enrollmentId}` as Href)
        : ("/(app)/account/courses" as Href);
    }
    case "LEAVE_REQUEST": {
      const leaveId = readStringField(objectPayload, "leaveRequestId") ?? refId;
      return leaveId
        ? (`/(app)/account/leave-requests/${leaveId}` as Href)
        : ("/(app)/admin/leave-requests" as Href);
    }
    case "ENROLLMENT_SCHEDULE_CHANGE_REQUEST": {
      const enrollmentId = readStringField(objectPayload, "studentEnrollmentId");
      return enrollmentId
        ? (`/(app)/admin/student-enrollment-schedules/${enrollmentId}` as Href)
        : ("/(app)/account/courses" as Href);
    }
    case "COACH_TIMESHEET":
    case "COURSE_STAFF_ASSIGNMENT":
    case "SESSION_ATTENDANCE_TASK":
    case "SESSION_EVALUATION_TASK": {
      const sessionId = readStringField(objectPayload, "classSessionId");
      return sessionId
        ? (`/(app)/class-sessions/${sessionId}` as Href)
        : ("/(app)/history/coach" as Href);
    }
    case "WALLET_TOP_UP_REQUEST":
      return "/(app)/account/wallet/pending-requests" as Href;
    case "WALLET_TRANSACTION":
      return "/(app)/account/wallet/transactions" as Href;
    case "WALLET":
      return "/(app)/account/wallet" as Href;
    case "TRIAL_REGISTRATION": {
      const classSessionId = readStringField(objectPayload, "classSessionId");
      return classSessionId
        ? (`/(app)/class-sessions/${classSessionId}/trial-students` as Href)
        : ("/(app)/history/trial" as Href);
    }
    case "MARKETING_CONTENT": {
      const contentId =
        readStringField(objectPayload, "marketingContentId") ??
        readStringField(objectPayload, "contentId") ??
        refId;
      return contentId
        ? (`/(app)/marketing/content/${contentId}` as Href)
        : ("/(app)/marketing/content" as Href);
    }
    case "MARKETING_TARGET": {
      const teamId = readStringField(objectPayload, "marketingTeamId");
      return teamId
        ? (`/(app)/marketing/groups/${teamId}/kpi` as Href)
        : ("/(app)/marketing" as Href);
    }
    case "MARKETING_REFERRAL": {
      const leadId = readStringField(objectPayload, "leadId");
      return leadId
        ? (`/(app)/marketing/leads/${leadId}` as Href)
        : ("/(app)/marketing/leads" as Href);
    }
    case "MARKETING_SOCIAL_ACCOUNT": {
      const accountId =
        readStringField(objectPayload, "marketingSocialAccountId") ?? refId;
      return accountId
        ? (`/(app)/marketing/social-accounts/${accountId}` as Href)
        : ("/(app)/marketing/social-accounts" as Href);
    }
    case "LEAD": {
      const leadId = readStringField(objectPayload, "leadId") ?? refId;
      return leadId
        ? (`/(app)/marketing/leads/${leadId}` as Href)
        : ("/(app)/marketing/leads" as Href);
    }
    case "BELT_EXAM":
      return "/(app)/account/general-info" as Href;
    case "COURSE": {
      const courseId = readStringField(objectPayload, "courseId") ?? refId;
      return courseId ? (`/(app)/courses/${courseId}` as Href) : null;
    }
    case "PERSON_PROFILE":
      return "/(app)/account/general-info" as Href;
    case "ACCOUNT_SECURITY":
      return "/(app)/account" as Href;
    case "DEVICE_ALERT":
      return "/(app)/admin/devices" as Href;
    case "ANNOUNCEMENT": {
      const recipientId = item.notificationRecipientId?.trim();
      return recipientId
        ? (`/(app)/notifications/${recipientId}` as Href)
        : null;
    }
    default:
      return null;
  }
}
