import { router, type Href } from "expo-router";

import type { AnnouncementComposerContext } from "../domain/announcement.types";
import { useAnnouncementComposerStore } from "../store/announcementComposer.store";

export const ANNOUNCEMENT_CREATE_HREF = "/announcements/create" as unknown as Href;
export const ANNOUNCEMENT_CONFIRM_HREF = "/announcements/confirm" as unknown as Href;

export const ANNOUNCEMENT_SCHEDULED_HREF = "/announcements/scheduled" as unknown as Href;

export function scheduledAnnouncementHref(scheduleId: string): Href {
  return `/announcements/scheduled/${scheduleId}` as unknown as Href;
}

export function announcementDetailHref(announcementId: string): Href {
  return `/announcements/${announcementId}` as unknown as Href;
}

export function announcementRecipientsHref(announcementId: string): Href {
  return `/announcements/${announcementId}/recipients` as unknown as Href;
}

/**
 * Single entry for host screens.
 *  - `mode: "GLOBAL"`     starts a session and pushes the full-screen composer.
 *  - `mode: "CONTEXTUAL"` starts a session; the `AnnouncementComposerHost`
 *    mounted in the app layout presents the bottom sheet (targets locked when
 *    `lockTargets` is set; the sheet can continue in full screen).
 * Callers must have checked access (`useAnnouncementTargetAccess`) first.
 */
export function openAnnouncementComposer(
  context: AnnouncementComposerContext,
): void {
  useAnnouncementComposerStore.getState().start(context);
  if (context.mode === "GLOBAL") {
    router.push(ANNOUNCEMENT_CREATE_HREF);
  }
}

/** Hook flavour for components that prefer hooks over importing the function. */
export function useOpenAnnouncementComposer() {
  return openAnnouncementComposer;
}
