import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";

import { useNotificationStore } from "@/features/notification/store/notification.store";
import { prefetchNotifications } from "@/features/notification/queries/notificationQueries";
import { getDaysOfMonth } from "@/features/class-session/domain/calendarDate";
import { useClassSessionCalendarQuery } from "@/features/class-session/hooks/useClassSessionCalendarQuery";
import { selectCurrentPersonId, useAuthStore } from "@/features/authentication/store/auth.store";

/**
 * Warms the data of the bottom-tab screens as soon as the tab shell mounts, so
 * switching tabs shows cached data instead of a cold loading state.
 *
 * - Schedule: current month grid (same query key as SessionScheduleScreen's
 *   initial state, so the screen reuses this cache entry).
 * - Notifications: first page of the unfiltered "all" list + unread badge.
 *
 * Home and Activities have no remote data of their own.
 */
export function useTabsPrefetch() {
  const queryClient = useQueryClient();
  const activePersonId = useAuthStore(selectCurrentPersonId);

  const calendarRange = useMemo(() => {
    const now = new Date();
    const days = getDaysOfMonth(now.getFullYear(), now.getMonth());
    return {
      fromDate: days[0].dateString,
      toDate: days[days.length - 1].dateString,
    };
  }, []);

  // Subscribes with the screen's exact key, handling personal/operational mode.
  useClassSessionCalendarQuery(calendarRange);

  useEffect(() => {
    prefetchNotifications(queryClient);
    void useNotificationStore
      .getState()
      .fetchUnreadCount({ personId: activePersonId });
  }, [activePersonId, queryClient]);
}
