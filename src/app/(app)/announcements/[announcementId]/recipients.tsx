import { useLocalSearchParams } from "expo-router";

import {
  ANNOUNCEMENT_READ_PERMISSIONS,
  AnnouncementRecipientsScreen,
} from "@/features/announcement";
import { RequireAnyPermission } from "@/routes/navigation/RequireAnyPermission";

export default function AnnouncementRecipientsRoute() {
  const { announcementId, read } = useLocalSearchParams<{
    announcementId?: string;
    read?: string;
  }>();
  return (
    <RequireAnyPermission permissions={ANNOUNCEMENT_READ_PERMISSIONS}>
      <AnnouncementRecipientsScreen
        announcementId={announcementId}
        initialRead={read}
      />
    </RequireAnyPermission>
  );
}
