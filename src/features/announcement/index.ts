// Public surface of the announcement feature. Other features must import from here only.
export * from "./api/announcement.dto";

export type {
  AnnouncementComposerContext,
  AnnouncementComposerMode,
  AnnouncementPickerFilters,
  AnnouncementSelectedTarget,
  AnnouncementTargetMeta,
} from "./domain/announcement.types";

export {
  ANNOUNCEMENT_ANY_PERMISSIONS,
  ANNOUNCEMENT_READ_PERMISSIONS,
  ANNOUNCEMENT_SEND_PERMISSIONS,
} from "./constants/announcement.constants";

// Entry points for host screens (Phase 3).
export {
  announcementDetailHref,
  openAnnouncementComposer,
  useOpenAnnouncementComposer,
} from "./navigation/openAnnouncementComposer";
export { useAnnouncementTargetAccess } from "./hooks/useAnnouncementTargetAccess";
export { useAnnouncementAccess } from "./hooks/useAnnouncementAccess";
export { AnnouncementActionButton } from "./components/AnnouncementActionButton";
export { AnnouncementComposerHost } from "./components/AnnouncementComposerHost";
export { AnnouncementHistoryList } from "./components/AnnouncementHistoryList";

export { default as AnnouncementCreateScreen } from "./screens/AnnouncementCreateScreen";
export { default as AnnouncementConfirmScreen } from "./screens/AnnouncementConfirmScreen";
export { default as AnnouncementDetailScreen } from "./screens/AnnouncementDetailScreen";
export { default as AnnouncementManagementScreen } from "./screens/AnnouncementManagementScreen";
export { default as AnnouncementRecipientsScreen } from "./screens/AnnouncementRecipientsScreen";

// Phase 3/4 host-screen helpers.
export {
  branchTarget,
  classSessionTarget,
  courseScheduleTarget,
  courseTarget,
  personTarget,
  trainingPlanTarget,
} from "./domain/announcementContextTargets";
export { capIds, toggleSelection } from "./domain/announcementSelection";
export {
  buildPostUpdateSuggestion,
  diffFields,
  type PostUpdateSuggestion,
} from "./domain/postUpdateSuggestion";
export { useAnnouncementAction } from "./hooks/useAnnouncementAction";
export { useAnnouncementHistoryAccess } from "./hooks/useAnnouncementHistoryAccess";
export { useAnnouncementSelection } from "./hooks/useAnnouncementSelection";
export { usePostUpdateSuggestion } from "./hooks/usePostUpdateSuggestion";
export { AnnouncementHistoryMenuItem } from "./components/AnnouncementHistoryMenuItem";
export { AnnouncementSelectionBar } from "./components/AnnouncementSelectionBar";
export { PostUpdateSuggestionCard } from "./components/PostUpdateSuggestionCard";
export { default as AnnouncementTargetHistoryScreen } from "./screens/AnnouncementTargetHistoryScreen";
export {
  COURSE_SCOPE_LABELS,
  resolveCourseScopes,
  type CourseAnnouncementScope,
} from "./domain/announcementScopes";
export { useCourseAnnouncementScopes } from "./hooks/useCourseAnnouncementScopes";
export { useAnnouncementLimits } from "./hooks/useAnnouncementLimits";
export {
  usePersonAnnouncementSelection,
  type SelectablePerson,
} from "./hooks/usePersonAnnouncementSelection";
export { AnnouncementSelectableRow } from "./components/AnnouncementSelectableRow";

// Phase 5.
export { default as ScheduledAnnouncementListScreen } from "./screens/ScheduledAnnouncementListScreen";
export { default as ScheduledAnnouncementDetailScreen } from "./screens/ScheduledAnnouncementDetailScreen";
export { ANNOUNCEMENT_SCHEDULED_HREF } from "./navigation/openAnnouncementComposer";
