import { useMemo } from "react";

import { useCanAny } from "@/features/authorization";

import type {
  AnnouncementAudienceType,
  AnnouncementTargetAccess,
  AnnouncementTargetRef,
} from "../api/announcement.dto";
import { ANNOUNCEMENT_SEND_PERMISSIONS } from "../constants/announcement.constants";
import { targetKey } from "../domain/announcementTargets";
import { useValidateAnnouncementTargets } from "../queries/announcementQueries";

export type AnnouncementTargetAccessResult = {
  /** Cheap permission pre-check (no network). Use it to hide entry points. */
  hasSendPermission: boolean;
  isLoading: boolean;
  isError: boolean;
  /** True only after the server confirmed EVERY target is sendable. */
  canSend: boolean;
  canSendUrgent: boolean;
  allowedAudiences: AnnouncementAudienceType[];
  byTarget: ReadonlyMap<string, AnnouncementTargetAccess>;
  refetch: () => void;
};

/**
 * Batched (single request) access check for host screens deciding whether to
 * show a "send announcement" entry for given targets. Phase 3 consumers pass the
 * targets they would lock; never call this per list row.
 */
export function useAnnouncementTargetAccess(
  targets: readonly AnnouncementTargetRef[],
  enabled = true,
): AnnouncementTargetAccessResult {
  const hasSendPermission = useCanAny(ANNOUNCEMENT_SEND_PERMISSIONS);
  const query = useValidateAnnouncementTargets(
    targets,
    enabled && hasSendPermission,
  );
  const data = query.data;
  const targetCount = targets.length;
  const { isLoading, isError, refetch } = query;

  return useMemo(() => {
    const byTarget = new Map<string, AnnouncementTargetAccess>();
    for (const item of data?.targets ?? []) {
      byTarget.set(targetKey(item), item);
    }
    const allAllowed =
      Boolean(data) &&
      targetCount > 0 &&
      (data?.targets ?? []).every((item) => item.allowed && item.canSend);
    return {
      hasSendPermission,
      isLoading,
      isError,
      canSend: hasSendPermission && Boolean(data?.canSend) && allAllowed,
      canSendUrgent: Boolean(data?.canSendUrgent),
      allowedAudiences: data?.allowedAudiences ?? [],
      byTarget,
      refetch: () => void refetch(),
    };
  }, [data, hasSendPermission, isLoading, isError, refetch, targetCount]);
}
