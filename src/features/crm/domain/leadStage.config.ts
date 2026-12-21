import type { LeadStatus } from "@/contract/java-enums";

export type LeadProgressActionId =
  | "contact"
  | "bookTrial"
  | "viewTrials"
  | "convert"
  | "reopen";

export type LeadStageActionSpec = {
  id: LeadProgressActionId;
  label: string;
};

export type LeadStageConfig = {
  status: LeadStatus;
  stageIndex: number;
  stageCount: number;
  showProgress: boolean;
  title: string;
  description: string;
  tone: "primary" | "success" | "neutral";
  primaryAction?: LeadStageActionSpec;
  secondaryAction?: LeadStageActionSpec;
  tertiaryAction?: LeadStageActionSpec;
  canMarkLost: boolean;
};

export const LEAD_PROGRESS_STAGES: readonly {
  status: Exclude<LeadStatus, "LOST">;
  index: number;
  timelineLabel: string;
}[] = [
  { status: "NEW", index: 1, timelineLabel: "Ghi danh mới" },
  { status: "CONTACTED", index: 2, timelineLabel: "Liên hệ tư vấn" },
  { status: "TRIAL_BOOKED", index: 3, timelineLabel: "Đặt lịch tập thử" },
  { status: "TRIAL_ATTENDED", index: 4, timelineLabel: "Tham gia tập thử" },
  { status: "CONVERTED", index: 5, timelineLabel: "Đăng ký chính thức" },
];

export const LEAD_STAGE_CONFIG: Record<LeadStatus, LeadStageConfig> = {
  NEW: {
    status: "NEW",
    stageIndex: 1,
    stageCount: 5,
    showProgress: true,
    title: "Chưa liên hệ",
    description: "Liên hệ và tư vấn cho khách hàng.",
    tone: "primary",
    primaryAction: { id: "contact", label: "Xác nhận đã liên hệ" },
    secondaryAction: { id: "bookTrial", label: "Đặt lịch tập thử" },
    tertiaryAction: { id: "convert", label: "Đăng ký chính thức" },
    canMarkLost: true,
  },
  CONTACTED: {
    status: "CONTACTED",
    stageIndex: 2,
    stageCount: 5,
    showProgress: true,
    title: "Đã liên hệ",
    description: "Sắp xếp lịch tập thử hoặc đăng ký.",
    tone: "primary",
    primaryAction: { id: "bookTrial", label: "Đặt lịch tập thử" },
    secondaryAction: { id: "convert", label: "Đăng ký chính thức" },
    canMarkLost: true,
  },
  TRIAL_BOOKED: {
    status: "TRIAL_BOOKED",
    stageIndex: 3,
    stageCount: 5,
    showProgress: true,
    title: "Đã đặt lịch tập thử",
    description: "Theo dõi việc tham gia buổi tập thử.",
    tone: "primary",
    primaryAction: { id: "viewTrials", label: "Xem lịch tập thử" },
    secondaryAction: { id: "convert", label: "Đăng ký chính thức" },
    canMarkLost: true,
  },
  TRIAL_ATTENDED: {
    status: "TRIAL_ATTENDED",
    stageIndex: 4,
    stageCount: 5,
    showProgress: true,
    title: "Đã tham gia tập thử",
    description: "Tư vấn gói tập và hoàn tất đăng ký.",
    tone: "primary",
    primaryAction: { id: "convert", label: "Đăng ký chính thức" },
    secondaryAction: { id: "bookTrial", label: "Đặt thêm lịch tập thử" },
    canMarkLost: true,
  },
  CONVERTED: {
    status: "CONVERTED",
    stageIndex: 5,
    stageCount: 5,
    showProgress: true,
    title: "Đã đăng ký chính thức",
    description: "Khách hàng đã trở thành học viên.",
    tone: "success",
    canMarkLost: false,
  },
  LOST: {
    status: "LOST",
    stageIndex: 0,
    stageCount: 5,
    showProgress: false,
    title: "Đã ngừng chăm sóc",
    description: "Khách hàng không tiếp tục ghi danh.",
    tone: "neutral",
    primaryAction: { id: "reopen", label: "Mở lại chăm sóc" },
    canMarkLost: false,
  },
};

export function getLeadStageConfig(
  status?: LeadStatus | string | null,
): LeadStageConfig {
  if (status && status in LEAD_STAGE_CONFIG) {
    return LEAD_STAGE_CONFIG[status as LeadStatus];
  }
  return LEAD_STAGE_CONFIG.NEW;
}
