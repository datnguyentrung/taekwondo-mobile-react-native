import {
  DEFAULT_ANNOUNCEMENT_LIMITS,
  type AnnouncementLimits,
} from "../api/announcement.dto";
import { useAnnouncementAccess } from "./useAnnouncementAccess";

/** Server limits (capabilities) with the contract fallback 150/1000/50/100. */
export function useAnnouncementLimits(): AnnouncementLimits {
  const { capabilities } = useAnnouncementAccess();
  return capabilities?.limits ?? DEFAULT_ANNOUNCEMENT_LIMITS;
}
