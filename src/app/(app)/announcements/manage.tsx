import {
  ANNOUNCEMENT_ANY_PERMISSIONS,
  AnnouncementManagementScreen,
} from "@/features/announcement";
import { RequireAnyPermission } from "@/routes/navigation/RequireAnyPermission";

export default function AnnouncementManagementRoute() {
  return (
    <RequireAnyPermission permissions={ANNOUNCEMENT_ANY_PERMISSIONS}>
      <AnnouncementManagementScreen />
    </RequireAnyPermission>
  );
}
