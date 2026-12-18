import { useCallback, useMemo } from "react";

import type { AnnouncementTargetType } from "../api/announcement.dto";
import type { AnnouncementSelectedTarget } from "../domain/announcement.types";
import { toTargetRefs } from "../domain/announcementTargets";
import { openAnnouncementComposer } from "../navigation/openAnnouncementComposer";
import { useAnnouncementTargetAccess } from "./useAnnouncementTargetAccess";

export type UseAnnouncementActionOptions = {
  sourceScreen: string;
  targets: readonly AnnouncementSelectedTarget[];
  lockTargets?: boolean;
  allowedTargetTypes?: readonly AnnouncementTargetType[];
  initialTitle?: string;
  initialBody?: string;
  /** Skip the validate call (e.g. while the host entity is still loading). */
  enabled?: boolean;
};

/**
 * For hosts that render the trigger themselves (FloatingActionItem, menu row,
 * header action). `canSend` is true only after ONE batched validate call
 * confirmed every target; `open` starts a contextual composer with targets
 * locked by default.
 */
export function useAnnouncementAction({
  sourceScreen,
  targets,
  lockTargets = true,
  allowedTargetTypes,
  initialTitle,
  initialBody,
  enabled = true,
}: UseAnnouncementActionOptions) {
  const refs = useMemo(
    () => (enabled ? toTargetRefs(targets) : []),
    [enabled, targets],
  );
  const access = useAnnouncementTargetAccess(refs, enabled);
  const open = useCallback(() => {
    openAnnouncementComposer({
      sourceScreen,
      mode: "CONTEXTUAL",
      initialTargets: targets,
      allowedTargetTypes,
      lockTargets,
      initialTitle,
      initialBody,
    });
  }, [
    allowedTargetTypes,
    initialBody,
    initialTitle,
    lockTargets,
    sourceScreen,
    targets,
  ]);
  return {
    canSend: enabled && access.canSend,
    isLoading: access.isLoading,
    access,
    open,
  };
}
