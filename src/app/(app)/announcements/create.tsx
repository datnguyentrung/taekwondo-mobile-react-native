import { AnnouncementCreateScreen, ANNOUNCEMENT_SEND_PERMISSIONS } from "@/features/announcement";
import { RequireAnyPermission } from "@/routes/navigation/RequireAnyPermission";

export default function AnnouncementCreateRoute() {
  return (
    <RequireAnyPermission permissions={ANNOUNCEMENT_SEND_PERMISSIONS}>
      <AnnouncementCreateScreen />
    </RequireAnyPermission>
  );
}
