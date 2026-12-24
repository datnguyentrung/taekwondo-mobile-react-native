/**
 * Inert stand-in for `@/features/announcement` in host-screen tests that do not
 * exercise announcements (keeps their import graph light).
 * Usage: jest.mock('@/features/announcement', () => require('@/features/announcement/testing/announcementFeatureMock').announcementFeatureMock);
 */
const noop = () => undefined;
const Null = () => null;
export const announcementFeatureMock = {
  usePersonAnnouncementSelection: () => ({
    canSelect: false, selecting: false, start: noop, cancel: noop, ids: [],
    maxTargets: 50, toggle: noop, send: noop, sendDisabled: true,
  }),
  useAnnouncementAction: () => ({ canSend: false, isLoading: false, open: noop }),
  useAnnouncementHistoryAccess: () => false,
  useAnnouncementSelection: () => ({ ids: [], selecting: false, setSelecting: noop, toggle: () => ({ ids: [] }), clear: noop, prune: noop }),
  useAnnouncementLimits: () => ({ maxTargets: 50 }),
  useAnnouncementTargetAccess: () => ({ canSend: false, isLoading: false, byTarget: new Map(), hasSendPermission: false }),
  useCourseAnnouncementScopes: () => ({ scopes: [], isLoading: false }),
  usePostUpdateSuggestion: () => ({ suggestion: null, suggest: noop, dismiss: noop }),
  buildPostUpdateSuggestion: () => null,
  capIds: (ids: unknown) => ids,
  courseScheduleTarget: (input: unknown) => input,
  diffFields: () => [],
  courseTarget: (input: unknown) => input,
  COURSE_SCOPE_LABELS: {},
  openAnnouncementComposer: noop,
  AnnouncementSelectableRow: ({ children }: { children: unknown }) => children,
  AnnouncementSelectionBar: Null,
  AnnouncementHistoryMenuItem: Null,
  PostUpdateSuggestionCard: Null,
};
