import type {
  ContentPlatform,
  ContentType,
  LeadSource,
  LeadStatus,
  MarketingTabKey,
  MarketingTimePeriod,
} from "../domain/marketing.types";

export const MARKETING_TABS: readonly {
  key: MarketingTabKey;
  label: string;
  title: string;
}[] = [
  { key: "overview", label: "Tổng quan", title: "Marketing" },
  { key: "enrollment", label: "Tuyển sinh", title: "Tuyển sinh" },
  { key: "content", label: "Nội dung", title: "Nội dung Marketing" },
  { key: "team", label: "Đội ngũ", title: "Đội ngũ Marketing" },
] as const;

export const TIME_PERIOD_OPTIONS: readonly {
  value: MarketingTimePeriod;
  label: string;
}[] = [
  { value: "today", label: "Hôm nay" },
  { value: "this_week", label: "Tuần này" },
  { value: "this_month", label: "Tháng này" },
  { value: "this_quarter", label: "Quý này" },
  { value: "this_year", label: "Năm nay" },
  { value: "custom", label: "Tùy chỉnh" },
] as const;

export const LEAD_SOURCE_LABELS: Record<LeadSource | "all", string> = {
  all: "Tất cả nguồn",
  tbot: "TBot",
  facebook: "Facebook",
  tiktok: "TikTok",
  direct: "Trực tiếp",
  other: "Khác / chưa xác định",
};

export const LEAD_STATUS_META: Record<
  LeadStatus,
  { label: string; tone: "error" | "warning" | "info" | "success" | "neutral" }
> = {
  uncontacted: { label: "Chưa liên hệ", tone: "error" },
  need_trial_schedule: { label: "Chưa hẹn được lịch tập thử", tone: "warning" },
  no_show: { label: "Không đến theo lịch hẹn", tone: "error" },
  trial_in_progress: { label: "Đang tập thử", tone: "info" },
  trial_done_unregistered: {
    label: "Tập thử xong, chưa đăng ký",
    tone: "warning",
  },
  registered_unpaid: { label: "Đã đăng ký, chưa đóng phí", tone: "warning" },
  paid: { label: "Đã đóng phí", tone: "success" },
};

export const PLATFORM_OPTIONS: readonly {
  value: ContentPlatform | "all";
  label: string;
}[] = [
  { value: "all", label: "Mọi nền tảng" },
  { value: "facebook", label: "Facebook" },
  { value: "instagram", label: "Instagram" },
  { value: "tiktok", label: "TikTok" },
  { value: "youtube", label: "YouTube" },
] as const;

export const CONTENT_TYPE_OPTIONS: readonly {
  value: ContentType;
  label: string;
}[] = [
  { value: "video", label: "Video" },
  { value: "reel_shorts", label: "Reel / Shorts" },
  { value: "post", label: "Bài viết" },
  { value: "image", label: "Hình ảnh" },
  { value: "other", label: "Khác" },
] as const;

export const STAFF_SORT_OPTIONS = [
  { value: "paid", label: "Đã đóng phí" },
  { value: "enrolled", label: "Ghi danh" },
  { value: "conversion", label: "Tỷ lệ chuyển đổi" },
  { value: "kpi", label: "KPI nội dung tuần" },
] as const;

export type StaffSortKey = (typeof STAFF_SORT_OPTIONS)[number]["value"];
