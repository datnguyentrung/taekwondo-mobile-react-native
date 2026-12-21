/**
 * Manual-announcement DTOs. Mirrors the frozen contract for
 * `/api/v1/notifications/announcements`. Times are backend `LocalDateTime`
 * strings (Asia/Ho_Chi_Minh, no offset); never convert them with device TZ.
 */

export const ANNOUNCEMENT_TARGET_TYPES = [
  "TENANT",
  "BRANCH",
  "COURSE",
  "COURSE_SCHEDULE",
  "CLASS_SCHEDULE",
  "CLASS_SESSION",
  "TRAINING_PLAN",
  "PERSON",
  "USER",
  "ROLE",
] as const;
export type AnnouncementTargetType = (typeof ANNOUNCEMENT_TARGET_TYPES)[number];

/** `DIRECT` is server-internal for USER/ROLE targets and is never requestable. */
export type AnnouncementAudienceType =
  | "STUDENT"
  | "GUARDIAN"
  | "STAFF"
  | "DIRECT";
export type AnnouncementRequestableAudience = Exclude<
  AnnouncementAudienceType,
  "DIRECT"
>;
export const REQUESTABLE_AUDIENCES: readonly AnnouncementRequestableAudience[] =
  ["STUDENT", "GUARDIAN", "STAFF"];

export type AnnouncementPublishStatus =
  | "QUEUED"
  | "PROCESSING"
  | "COMPLETED"
  | "PARTIALLY_FAILED"
  | "FAILED";

export type AnnouncementPushStatus =
  | "PENDING"
  | "PROCESSING"
  | "ACCEPTED"
  | "FAILED"
  | "SKIPPED"
  | "COALESCED";

export interface AnnouncementTargetRef {
  type: AnnouncementTargetType;
  /** TENANT carries no id. BRANCH ids are numeric strings. */
  id?: string | null;
}

export interface AnnouncementLimits {
  maxTitleLength: number;
  maxBodyLength: number;
  maxTargets: number;
  maxPageSize: number;
}

export const DEFAULT_ANNOUNCEMENT_LIMITS: AnnouncementLimits = {
  maxTitleLength: 150,
  maxBodyLength: 1000,
  maxTargets: 50,
  maxPageSize: 100,
};

/** One validated target (same shape inside `targets/validate` and `capabilities.targetAccess`). */
export interface AnnouncementTargetAccess {
  type: AnnouncementTargetType;
  id: string | null;
  displayName: string | null;
  allowed: boolean;
  canSend: boolean;
  canReadHistory: boolean;
  allowedAudiences: AnnouncementAudienceType[];
  denialCode: string | null;
}

export interface AnnouncementCapabilities {
  canSend: boolean;
  canSendUrgent: boolean;
  canReadAll: boolean;
  canRetry: boolean;
  canReadOwn: boolean;
  canReadAssigned: boolean;
  canRemindUnread: boolean;
  canRevoke: boolean;
  canSchedule: boolean;
  canManageTemplates: boolean;
  allowedTargetTypes: AnnouncementTargetType[];
  allowedAudienceTypes: AnnouncementAudienceType[];
  limits: AnnouncementLimits;
  targetAccess?: AnnouncementTargetAccess | null;
}

export interface AnnouncementTargetOption {
  type: AnnouncementTargetType;
  id: string | null;
  displayName: string;
  description?: string | null;
  branchId?: number | null;
  branchName?: string | null;
  courseId?: string | null;
  courseName?: string | null;
  allowedAudiences?: AnnouncementAudienceType[] | null;
  status?: string | null;
  weekday?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  sessionDate?: string | null;
  sessionStatus?: string | null;
  courseScheduleId?: string | null;
  branchAddress?: string | null;
  studentCode?: string | null;
  roleCode?: string | null;
  selectable?: boolean | null;
  disabledReason?: string | null;
}

export interface AnnouncementTargetListParams {
  type: AnnouncementTargetType;
  keyword?: string;
  branchId?: number;
  courseId?: string;
  courseScheduleId?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  size?: number;
}

export interface ValidateTargetsRequest {
  targets: AnnouncementTargetRef[];
}

export interface ValidateTargetsResponse {
  canSend: boolean;
  canSendUrgent: boolean;
  allowedAudiences: AnnouncementAudienceType[];
  targets: AnnouncementTargetAccess[];
}

export interface AnnouncementRequest {
  title: string;
  body: string;
  urgent: boolean;
  targets: AnnouncementTargetRef[];
  audiences: AnnouncementRequestableAudience[];
  clientRequestId: string;
  previewToken?: string | null;
}

export interface AnnouncementTargetView {
  type: AnnouncementTargetType;
  id: string | null;
  displayName: string | null;
}

export interface AnnouncementPreviewResponse {
  canSend: boolean;
  studentCount: number;
  studentAccountCount: number;
  guardianAccountCount: number;
  staffAccountCount: number;
  uniqueAccountCount: number;
  recipientCount: number;
  missingAccountStudentCount: number;
  pushEligibleAccountCount: number;
  noDeviceAccountCount: number;
  resolvedAt: string | null;
  targets: AnnouncementTargetView[];
  warnings: string[];
  previewToken?: string | null;
  previewExpiresAt?: string | null;
}

export interface AnnouncementSendResponse {
  announcementId: string;
  notificationId: string;
  status: AnnouncementPublishStatus;
  recipientCount: number;
  uniqueAccountCount: number;
  pushEligibleAccountCount: number;
  publishedAt: string | null;
  idempotentReplay: boolean;
  queued: boolean;
}

export interface AnnouncementRequestStatus {
  clientRequestId: string;
  announcementId: string;
  notificationId: string;
  status: AnnouncementPublishStatus;
  recipientCount: number;
  uniqueAccountCount: number;
}

export interface AnnouncementSender {
  userId: string;
  personId: string | null;
  displayName: string | null;
}

export interface AnnouncementHistoryItem {
  announcementId: string;
  title: string;
  urgent: boolean;
  sender: AnnouncementSender | null;
  targetSummary: string | null;
  status: AnnouncementPublishStatus;
  recipientCount: number;
  uniqueAccountCount: number;
  readCount: number;
  pushAcceptedCount: number;
  pushFailedCount: number;
  publishedAt: string | null;
  /** Set when the announcement was revoked (independent of push status). */
  revokedAt?: string | null;
}

export interface AnnouncementHistoryParams {
  keyword?: string;
  targetType?: AnnouncementTargetType;
  targetId?: string;
  senderUserId?: string;
  status?: AnnouncementPublishStatus;
  urgent?: boolean;
  fromDate?: string;
  toDate?: string;
  page?: number;
  size?: number;
}

export interface AnnouncementPushStats {
  unit: string;
  total: number;
  pending: number;
  processing: number;
  accepted: number;
  failed: number;
  skipped: number;
}

export interface AnnouncementStatistics {
  recipientCount: number;
  uniqueAccountCount: number;
  readRecipientCount: number;
  unreadRecipientCount: number;
  readRate: number;
  push: AnnouncementPushStats;
}

export interface AnnouncementDetailActions {
  canRetry: boolean;
  retryableFailedCount: number;
  canRevoke: boolean;
  canRemindUnread: boolean;
  nextRemindAvailableAt: string | null;
  remindCount: number;
  remindMax: number;
}

export interface AnnouncementDetail {
  announcementId: string;
  notificationId: string;
  title: string;
  body: string;
  urgent: boolean;
  status: AnnouncementPublishStatus;
  sender: AnnouncementSender | null;
  targets: AnnouncementTargetView[];
  audiences: AnnouncementAudienceType[];
  statistics: AnnouncementStatistics;
  publishedAt: string | null;
  completedAt: string | null;
  actions?: AnnouncementDetailActions | null;
  lifecycle?: AnnouncementLifecycle | null;
}

export interface AnnouncementLifecycle {
  revoked: boolean;
  revokedAt: string | null;
  revokedByName: string | null;
  revokeReason: string | null;
}

export interface RevokeAnnouncementRequest {
  /** 5-500 characters after trimming. */
  reason: string;
  clientRequestId?: string | null;
}

export interface RevokeAnnouncementResponse {
  announcementId: string;
  revoked: boolean;
  alreadyRevoked: boolean;
  revokedAt: string | null;
  revokeReason: string | null;
  skippedPendingPushCount: number;
}

export interface RemindUnreadRequest {
  /** New UUID per user-intended reminder; keep it when retrying after a timeout. */
  clientRequestId: string;
  channel: "PUSH";
}

export interface RemindUnreadResponse {
  announcementId: string;
  clientRequestId: string;
  targetedAccountCount: number;
  remindCount: number;
  remindMax: number;
  nextRemindAvailableAt: string | null;
  idempotentReplay: boolean;
}

export type ScheduledAnnouncementStatus =
  | "SCHEDULED"
  | "PROCESSING"
  | "SENT"
  | "CANCELED"
  | "FAILED";

export interface ScheduleAnnouncementRequest {
  title: string;
  body: string;
  urgent: boolean;
  targets: AnnouncementTargetRef[];
  audiences: AnnouncementRequestableAudience[];
  /** Local Asia/Ho_Chi_Minh "yyyy-MM-ddTHH:mm:ss", no offset. */
  scheduledAt: string;
  /** Required on POST, optional on PUT. */
  clientRequestId?: string;
}

export interface ScheduledAnnouncement {
  scheduleId: string;
  status: ScheduledAnnouncementStatus;
  scheduledAt: string;
  title: string;
  body: string;
  urgent: boolean;
  targets: AnnouncementTargetRef[];
  audiences: AnnouncementAudienceType[];
  failureReason: string | null;
  announcementId: string | null;
  createdByUserId: string;
  createdAt: string;
  executedAt: string | null;
  canceledAt: string | null;
  canEdit: boolean;
  canCancel: boolean;
}

export interface ScheduledAnnouncementListParams {
  status?: ScheduledAnnouncementStatus;
  page?: number;
  size?: number;
}

export interface AnnouncementRecipientItem {
  recipientId: string;
  recipientUserId: string;
  recipientDisplayName: string | null;
  contextPersonId: string | null;
  contextPersonName: string | null;
  audienceTypes: AnnouncementAudienceType[];
  read: boolean;
  readAt: string | null;
  pushStatus: AnnouncementPushStatus | null;
  pushErrorCode: string | null;
}

export interface AnnouncementRecipientParams {
  keyword?: string;
  read?: boolean;
  pushStatus?: AnnouncementPushStatus;
  audienceType?: AnnouncementRequestableAudience;
  page?: number;
  size?: number;
}

export interface AnnouncementRetryResponse {
  announcementId: string;
  retryQueuedCount: number;
  status: AnnouncementPublishStatus;
}
