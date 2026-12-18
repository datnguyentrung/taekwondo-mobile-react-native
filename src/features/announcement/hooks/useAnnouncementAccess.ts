import { useCanAny } from "@/features/authorization";

import {
  ANNOUNCEMENT_READ_PERMISSIONS,
  ANNOUNCEMENT_SEND_PERMISSIONS,
} from "../constants/announcement.constants";
import { useAnnouncementCapabilities } from "../queries/announcementQueries";

/**
 * Feature-level gate: permission codes decide first (no flash of UI for users
 * who can never use it); `/capabilities` then refines once loaded.
 * Never role based.
 */
export function useAnnouncementAccess() {
  const hasSendPermission = useCanAny(ANNOUNCEMENT_SEND_PERMISSIONS);
  const hasHistoryPermission = useCanAny(ANNOUNCEMENT_READ_PERMISSIONS);
  const capabilitiesQuery = useAnnouncementCapabilities(
    undefined,
    hasSendPermission || hasHistoryPermission,
  );
  const capabilities = capabilitiesQuery.data;

  const canSend = hasSendPermission && (capabilities ? capabilities.canSend : true);
  const canReadHistory =
    hasHistoryPermission &&
    (capabilities
      ? capabilities.canReadAll ||
        capabilities.canReadOwn ||
        capabilities.canReadAssigned ||
        capabilities.canSend
      : true);

  return {
    canSend,
    canReadHistory,
    canAccess: canSend || canReadHistory,
    capabilities,
    isLoading: capabilitiesQuery.isLoading,
    refetch: capabilitiesQuery.refetch,
  };
}
