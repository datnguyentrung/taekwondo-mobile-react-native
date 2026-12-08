import type { MarketingTeamStatus } from "@/contract/java-enums";

export type MarketingTabKey = "overview" | "enrollment" | "content" | "team";

export type MarketingTimePeriod =
  | "today"
  | "this_week"
  | "this_month"
  | "this_quarter"
  | "this_year"
  | "custom";

export type LeadSource = "tbot" | "facebook" | "tiktok" | "direct" | "other";

export type LeadStatus =
  | "uncontacted"
  | "need_trial_schedule"
  | "no_show"
  | "trial_in_progress"
  | "trial_done_unregistered"
  | "registered_unpaid"
  | "paid";

export type ContentPlatform = "facebook" | "tiktok" | "youtube" | "instagram";

export type ContentType = "video" | "reel_shorts" | "post" | "image" | "other";

export type ContentSyncStatus = "synced" | "pending" | "failed" | "unsupported";

export interface MarketingAlertItem {
  id: string;
  key: "overdue_care" | "need_trial" | "kpi_behind" | "metric_drop";
  title: string;
  count: number;
  severity: "error" | "warning" | "info";
  targetTab: MarketingTabKey;
  leadStatusFilter?: LeadStatus;
}

export interface EnrollmentTrendPoint {
  label: string;
  enrolled: number;
  trial: number;
  paid: number;
}

export interface FunnelStage {
  key: string;
  label: string;
  count: number;
  percentage: number;
  tone: "slate" | "blue" | "success";
}

export interface SourcePerformanceItem {
  source: LeadSource;
  label: string;
  enrolled: number;
  paid: number;
  conversionRate: number;
}

export interface LeadTimelineEvent {
  id: string;
  step: number;
  title: string;
  meta: string;
}

export interface MarketingLead {
  id: string;
  studentName: string;
  age: number;
  branchName: string;
  source: LeadSource;
  referrerName?: string;
  assigneeId: string;
  assigneeName: string;
  parentPhoneMasked: string;
  status: LeadStatus;
  trialProgress: string;
  nextCareAt: string;
  updatedLabel: string;
  isOverdueCare: boolean;
  timeline: LeadTimelineEvent[];
}

export interface ContentGrowthPoint {
  date: string;
  views: number | null;
}

export interface MarketingContentItem {
  id: string;
  title: string;
  url: string;
  platform: ContentPlatform;
  platformLabel: string;
  contentType: ContentType;
  publishedDateLabel: string;
  ownerId: string;
  ownerName: string;
  participantIds: string[];
  participantNames: string[];
  views: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  reach?: number | null;
  thumbnailUrl?: string | null;
  note?: string | null;
  isHighPerforming: boolean;
  syncStatus: ContentSyncStatus;
  lastSyncedLabel: string;
  tbotVisits?: number;
  tbotLeads?: number;
  tbotPaid?: number;
  growthSeries: ContentGrowthPoint[];
}

export interface StaffMonthlyTrendPoint {
  month: string;
  paidCount: number;
}

export interface MarketingStaffMember {
  groupIds?: string[];
  id: string;
  name: string;
  groupId: string;
  groupName: string;
  paidCount: number;
  monthlyTarget: number;
  enrolledCount: number;
  trialCount: number;
  conversionRate: number;
  overdueLeadsCount: number;
  primaryContentCount: number;
  participatedContentCount: number;
  primaryContentViews: number;
  highPerformingVideos: number;
  weeklyKpiPercent: number;
  tbotNewVisitors: number;
  tbotStartedChats: number;
  tbotLinkEnrolled: number;
  tbotLinkPaid: number;
  bonusEligibleCount: number;
  monthlyTrend: StaffMonthlyTrendPoint[];
}

export interface MarketingGroup {
  id: string;
  name: string;
  description?: string | null;
  status?: MarketingTeamStatus;
  memberCount: number;
  leaderId: string;
  leaderName: string;
  monthlyPaid: number;
  monthlyTarget: number;
  weeklyContentDone: number;
  weeklyContentTarget: number;
}

export interface AlertRuleConfig {
  id: string;
  title: string;
  actionLabel: string;
  enabled: boolean;
}
