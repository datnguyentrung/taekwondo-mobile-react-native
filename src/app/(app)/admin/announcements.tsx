import { AnnouncementCreateScreen, ANNOUNCEMENT_SEND_PERMISSIONS } from "@/features/announcement";
import { RequireAnyPermission } from "@/routes/navigation/RequireAnyPermission";

/** Legacy entry kept for old links: now the global composer. */
export default function LegacyAnnouncementsRoute() {
  return (
    <RequireAnyPermission permissions={ANNOUNCEMENT_SEND_PERMISSIONS}>
      <AnnouncementCreateScreen />
    </RequireAnyPermission>
  );
}
