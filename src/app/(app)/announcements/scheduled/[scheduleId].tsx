import { useLocalSearchParams } from "expo-router";

import {
  ANNOUNCEMENT_SEND_PERMISSIONS,
  ScheduledAnnouncementDetailScreen,
} from "@/features/announcement";
import { RequireAnyPermission } from "@/routes/navigation/RequireAnyPermission";

export default function ScheduledAnnouncementDetailRoute() {
  const { scheduleId } = useLocalSearchParams<{ scheduleId?: string }>();
  return (
    <RequireAnyPermission permissions={ANNOUNCEMENT_SEND_PERMISSIONS}>
      <ScheduledAnnouncementDetailScreen scheduleId={scheduleId} />
    </RequireAnyPermission>
  );
}
