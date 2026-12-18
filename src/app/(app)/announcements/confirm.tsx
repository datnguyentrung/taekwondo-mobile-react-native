import { AnnouncementConfirmScreen, ANNOUNCEMENT_SEND_PERMISSIONS } from "@/features/announcement";
import { RequireAnyPermission } from "@/routes/navigation/RequireAnyPermission";

export default function AnnouncementConfirmRoute() {
  return (
    <RequireAnyPermission permissions={ANNOUNCEMENT_SEND_PERMISSIONS}>
      <AnnouncementConfirmScreen />
    </RequireAnyPermission>
  );
}
