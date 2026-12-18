import type {
  AnnouncementRequestableAudience,
  AnnouncementTargetType,
} from "../api/announcement.dto";

export type AnnouncementComposerMode = "GLOBAL" | "CONTEXTUAL";

/** A target the user picked (or the host screen locked in). */
export interface AnnouncementSelectedTarget {
  type: AnnouncementTargetType;
  /** `null` only for TENANT. */
  id: string | null;
  displayName: string;
  /** Short secondary line, e.g. "Thứ 2 · 18:00-19:00 · Cơ sở A". */
  subtitle?: string | null;
  /** Structured values used to resolve template variables. */
  meta?: AnnouncementTargetMeta;
}

export interface AnnouncementTargetMeta {
  courseName?: string | null;
  branchName?: string | null;
  branchAddress?: string | null;
  /** yyyy-MM-dd */
  sessionDate?: string | null;
  /** HH:mm */
  startTime?: string | null;
  endTime?: string | null;
}

/**
 * Entry contract for host screens (Phase 3). Everything is optional except
 * `sourceScreen` and `mode`.
 */
export interface AnnouncementComposerContext {
  sourceScreen: string;
  mode: AnnouncementComposerMode;
  initialTargets?: readonly AnnouncementSelectedTarget[];
  allowedTargetTypes?: readonly AnnouncementTargetType[];
  lockTargets?: boolean;
  /** Parent filters applied to the target picker (e.g. sessions of one course). */
  pickerFilters?: AnnouncementPickerFilters;
  initialTitle?: string;
  initialBody?: string;
}

export interface AnnouncementPickerFilters {
  branchId?: number;
  courseId?: string;
  courseScheduleId?: string;
}

export interface AnnouncementDraft {
  targets: AnnouncementSelectedTarget[];
  audiences: AnnouncementRequestableAudience[];
  /** Whether the user touched the audience chips (otherwise defaults apply). */
  audiencesTouched: boolean;
  title: string;
  body: string;
  urgent: boolean;
  templateId: string | null;
}

export interface AnnouncementDraftErrors {
  title?: string;
  body?: string;
  targets?: string;
  audiences?: string;
  urgent?: string;
  placeholders?: string;
}
