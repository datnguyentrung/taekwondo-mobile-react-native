import { useMemo } from "react";

import type { AnnouncementSelectedTarget } from "../domain/announcement.types";
import { resolveCourseScopes } from "../domain/announcementScopes";
import { toTargetRefs } from "../domain/announcementTargets";
import { useAnnouncementAccess } from "./useAnnouncementAccess";
import { useAnnouncementTargetAccess } from "./useAnnouncementTargetAccess";

/** Scopes (COURSE / COURSE_SCHEDULE / CLASS_SESSION) allowed for one course. */
export function useCourseAnnouncementScopes(
  courseTarget: AnnouncementSelectedTarget | null,
) {
  const { canSend, capabilities } = useAnnouncementAccess();
  const refs = useMemo(
    () => (courseTarget ? toTargetRefs([courseTarget]) : []),
    [courseTarget],
  );
  const access = useAnnouncementTargetAccess(refs, Boolean(courseTarget) && canSend);
  const scopes = useMemo(
    () =>
      canSend && capabilities
        ? resolveCourseScopes({
            capabilityTypes: capabilities.allowedTargetTypes,
            courseAllowed: access.canSend,
          })
        : [],
    [access.canSend, canSend, capabilities],
  );
  return { scopes, isLoading: access.isLoading };
}
