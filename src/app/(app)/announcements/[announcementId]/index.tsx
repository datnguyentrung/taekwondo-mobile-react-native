import { useLocalSearchParams } from "expo-router";

import {
  ANNOUNCEMENT_READ_PERMISSIONS,
  AnnouncementDetailScreen,
} from "@/features/announcement";
import { RequireAnyPermission } from "@/routes/navigation/RequireAnyPermission";

export default function AnnouncementDetailRoute() {
  const { announcementId } = useLocalSearchParams<{ announcementId?: string }>();
  return (
    <RequireAnyPermission permissions={ANNOUNCEMENT_READ_PERMISSIONS}>
      <AnnouncementDetailScreen announcementId={announcementId} />
    </RequireAnyPermission>
  );
}
