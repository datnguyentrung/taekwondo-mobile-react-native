import { useMemo } from "react";

import { Permission, useCan, useCanAny } from "@/features/authorization";

import type { AnnouncementTargetRef } from "../api/announcement.dto";
import { ANNOUNCEMENT_SEND_PERMISSIONS } from "../constants/announcement.constants";
import { targetKey } from "../domain/announcementTargets";
import { useAnnouncementAccess } from "./useAnnouncementAccess";
import { useAnnouncementTargetAccess } from "./useAnnouncementTargetAccess";

/**
 * Whether the "Thông báo của …" history entry may be shown for one target.
 *  - READ_ALL holders read every announcement of the tenant.
 *  - Senders rely on the per-target `canReadHistory` flag from the batched
 *    `targets/validate` call (assigned scope).
 *  - Anyone else never sees the entry.
 */
export function useAnnouncementHistoryAccess(
  target: AnnouncementTargetRef | null,
): boolean {
  const { canReadHistory } = useAnnouncementAccess();
  const hasReadAll = useCan(Permission.ANNOUNCEMENT_READ_ALL);
  const hasSendPermission = useCanAny(ANNOUNCEMENT_SEND_PERMISSIONS);
  const refs = useMemo(() => (target ? [target] : []), [target]);
  const access = useAnnouncementTargetAccess(
    refs,
    Boolean(target) && !hasReadAll,
  );
  if (!target || !canReadHistory) return false;
  if (hasReadAll) return true;
  if (!hasSendPermission) return false;
  const entry = access.byTarget.get(targetKey(target));
  return Boolean(entry?.allowed && entry.canReadHistory);
}
