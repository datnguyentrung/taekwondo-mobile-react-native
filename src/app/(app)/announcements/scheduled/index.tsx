import {
  ANNOUNCEMENT_SEND_PERMISSIONS,
  ScheduledAnnouncementListScreen,
} from "@/features/announcement";
import { RequireAnyPermission } from "@/routes/navigation/RequireAnyPermission";

export default function ScheduledAnnouncementsRoute() {
  return (
    <RequireAnyPermission permissions={ANNOUNCEMENT_SEND_PERMISSIONS}>
      <ScheduledAnnouncementListScreen />
    </RequireAnyPermission>
  );
}
