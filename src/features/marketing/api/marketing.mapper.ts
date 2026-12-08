import { fromApiContentType } from "../domain/contentType";
import { limitContentTitle } from "../domain/contentTitle";
import type {
  ContentPlatform,
  ContentSyncStatus,
  MarketingAlertItem,
  MarketingContentItem,
  MarketingGroup,
  MarketingStaffMember,
} from "../domain/marketing.types";

const PLATFORM_LABEL_MAP: Record<ContentPlatform, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube Shorts",
};

export function mapTeamDtoToGroup(dto: Record<string, any>): MarketingGroup {
  return {
    id: String(dto.marketingTeamId ?? dto.id ?? ""),
    name: dto.name ?? "Nhóm Marketing",
    description: typeof dto.description === "string" ? dto.description : null,
    status: String(dto.status).toUpperCase() === "INACTIVE" ? "INACTIVE" : "ACTIVE",
    memberCount: Number(dto.memberCount ?? dto.members?.length ?? 0),
    leaderId: String(dto.leaderId ?? ""),
    leaderName: dto.leaderName ?? "Chưa phân công",
    monthlyPaid: Number(dto.monthlyPaid ?? dto.paidCount ?? 0),
    monthlyTarget: Number(dto.monthlyTarget ?? 15),
    weeklyContentDone: Number(dto.weeklyContentDone ?? 0),
    weeklyContentTarget: Number(dto.weeklyContentTarget ?? 10),
  };
}

export function mapContentDtoToItem(dto: Record<string, any>): MarketingContentItem {
  const rawPlatform = String(dto.platform ?? "facebook").toLowerCase() as ContentPlatform;
  const platform: ContentPlatform =
    rawPlatform === "tiktok" || rawPlatform === "youtube" || rawPlatform === "instagram" ? rawPlatform : "facebook";

  const rawType = fromApiContentType(dto.contentType);
  const rawSync = String(dto.syncStatus ?? "pending").toLowerCase() as ContentSyncStatus;

  return {
    id: String(dto.marketingContentId ?? dto.id ?? ""),
    title: limitContentTitle(dto.title ?? "Nội dung Marketing"),
    url: dto.canonicalUrl ?? dto.url ?? dto.contentUrl ?? "",
    platform,
    platformLabel: PLATFORM_LABEL_MAP[platform],
    contentType: rawType,
    publishedDateLabel: dto.publishedAt ? String(dto.publishedAt).slice(0, 10) : "Hôm nay",
    ownerId: String(dto.primaryUserId ?? dto.ownerId ?? dto.creatorId ?? ""),
    ownerName: dto.primaryPersonName ?? dto.ownerName ?? dto.creatorName ?? "Nhân sự",
    participantIds: Array.isArray(dto.participantIds) ? dto.participantIds.map(String) : [],
    participantNames: Array.isArray(dto.participantNames) ? dto.participantNames : [],
    views: dto.viewCount == null && dto.views == null ? null : Number(dto.viewCount ?? dto.views),
    likes: dto.likeCount == null && dto.likes == null ? null : Number(dto.likeCount ?? dto.likes),
    comments: dto.commentCount == null && dto.comments == null ? null : Number(dto.commentCount ?? dto.comments),
    shares: dto.shareCount == null && dto.shares == null ? null : Number(dto.shareCount ?? dto.shares),
    reach: dto.reachCount == null && dto.reach == null ? null : Number(dto.reachCount ?? dto.reach),
    thumbnailUrl: typeof dto.thumbnailUrl === "string" && dto.thumbnailUrl.trim() ? dto.thumbnailUrl : null,
    note: typeof dto.note === "string" && dto.note.trim() ? dto.note : null,
    isHighPerforming: Boolean(dto.isHighPerforming),
    syncStatus: String(dto.syncStatus).toUpperCase() === "SUCCESS" ? "synced" : rawSync === "synced" || rawSync === "failed" || rawSync === "unsupported" ? rawSync : "pending",
    lastSyncedLabel: dto.lastSyncedAt ? String(dto.lastSyncedAt).replace("T", " ").slice(0, 16) : "chưa đồng bộ",
    tbotVisits: dto.tbotVisits !== undefined ? Number(dto.tbotVisits) : undefined,
    tbotLeads: dto.tbotLeads !== undefined ? Number(dto.tbotLeads) : undefined,
    tbotPaid: dto.tbotPaid !== undefined ? Number(dto.tbotPaid) : undefined,
    growthSeries: Array.isArray(dto.growthSeries) ? dto.growthSeries : [],
  };
}

export function mapUserPerformanceDtoToStaff(dto: Record<string, any>): MarketingStaffMember {
  return {
    id: String(dto.userId ?? dto.subjectId ?? dto.id ?? ""),
    name: dto.name ?? dto.fullName ?? "Nhân sự",
    groupId: String(dto.teamId ?? dto.groupId ?? ""),
    groupName: dto.teamName ?? dto.groupName ?? "",
    paidCount: Number(dto.paidEnrollment ?? dto.paidCount ?? 0),
    monthlyTarget: Number(dto.monthlyTarget ?? 10),
    enrolledCount: Number(dto.enrolledCount ?? 0),
    trialCount: Number(dto.trialAttended ?? dto.trialCount ?? 0),
    conversionRate: Number(dto.conversionRate ?? 0),
    overdueLeadsCount: Number(dto.overdueLeadsCount ?? 0),
    primaryContentCount: Number(dto.contentPrimary ?? dto.primaryContentCount ?? 0),
    participatedContentCount: Number(dto.contentParticipated ?? dto.participatedContentCount ?? 0),
    primaryContentViews: Number(dto.primaryViews ?? dto.primaryContentViews ?? 0),
    highPerformingVideos: Number(dto.highPerformingVideos ?? 0),
    weeklyKpiPercent: Number(dto.kpiCompletionPercentage ?? dto.weeklyKpiPercent ?? 0),
    tbotNewVisitors: Number(dto.referralVisits ?? dto.tbotNewVisitors ?? 0),
    tbotStartedChats: Number(dto.tbotStartedChats ?? 0),
    tbotLinkEnrolled: Number(dto.tbotLinkEnrolled ?? 0),
    tbotLinkPaid: Number(dto.tbotLinkPaid ?? 0),
    bonusEligibleCount: Number(dto.bonusEligibleCount ?? 0),
    monthlyTrend: Array.isArray(dto.monthlyTrend) ? dto.monthlyTrend : [],
  };
}

const ALERT_TYPE_MAP: Record<
  string,
  {
    key: MarketingAlertItem["key"];
    title: string;
    severity: MarketingAlertItem["severity"];
    targetTab: MarketingAlertItem["targetTab"];
    leadStatusFilter?: MarketingAlertItem["leadStatusFilter"];
  }
> = {
  UNASSIGNED_LEAD: {
    key: "overdue_care",
    title: "Khách chưa phân công",
    severity: "warning",
    targetTab: "enrollment",
  },
  UNTOUCHED_FOLLOW_UP: {
    key: "overdue_care",
    title: "Khách quá hạn chăm sóc",
    severity: "error",
    targetTab: "enrollment",
  },
  REASSIGNMENT_SUGGESTED: {
    key: "overdue_care",
    title: "Đề xuất chuyển phụ trách",
    severity: "warning",
    targetTab: "enrollment",
  },
  TRIAL_FOLLOW_UP: {
    key: "need_trial",
    title: "Khách cần hẹn tập thử",
    severity: "warning",
    targetTab: "enrollment",
    leadStatusFilter: "need_trial_schedule",
  },
  CONTENT_SYNC_FAILED: {
    key: "metric_drop",
    title: "Nội dung lỗi đồng bộ",
    severity: "error",
    targetTab: "content",
  },
  BUSINESS_HOURS_CONTACT_SLA: {
    key: "overdue_care",
    title: "Quá SLA liên hệ giờ hành chính",
    severity: "error",
    targetTab: "enrollment",
  },
  LEAD_DECLINE: {
    key: "metric_drop",
    title: "Lượng khách mới giảm",
    severity: "info",
    targetTab: "overview",
  },
  PAID_ENROLLMENT_DECLINE: {
    key: "metric_drop",
    title: "Tỉ lệ đóng phí giảm",
    severity: "info",
    targetTab: "overview",
  },
  KPI_AT_RISK: {
    key: "kpi_behind",
    title: "KPI có nguy cơ trễ",
    severity: "warning",
    targetTab: "team",
  },
  PERSONNEL_BEHIND_KPI: {
    key: "kpi_behind",
    title: "Nhân sự chậm tiến độ KPI",
    severity: "warning",
    targetTab: "team",
  },
};

export function mapAlertDtoToItem(dto: Record<string, any>, index = 0): MarketingAlertItem {
  const rawType = String(dto.type ?? dto.key ?? "").toUpperCase();
  const mapped = ALERT_TYPE_MAP[rawType];

  return {
    id: String(dto.id ?? `${rawType || "alert"}-${index}`),
    key: mapped?.key ?? "overdue_care",
    title: dto.title ?? mapped?.title ?? (dto.type ? String(dto.type) : "Cảnh báo Marketing"),
    count: Number(dto.count ?? 0),
    severity: dto.severity ?? mapped?.severity ?? "warning",
    targetTab: dto.targetTab ?? mapped?.targetTab ?? "overview",
    leadStatusFilter: dto.leadStatusFilter ?? mapped?.leadStatusFilter,
  };
}
