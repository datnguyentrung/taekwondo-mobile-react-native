import { useLocalSearchParams } from "expo-router";

import {
  ANNOUNCEMENT_READ_PERMISSIONS,
  AnnouncementTargetHistoryScreen,
} from "@/features/announcement";
import { RequireAnyPermission } from "@/routes/navigation/RequireAnyPermission";

export default function AnnouncementTargetHistoryRoute() {
  const { targetType, targetId, title } = useLocalSearchParams<{
    targetType?: string;
    targetId?: string;
    title?: string;
  }>();
  return (
    <RequireAnyPermission permissions={ANNOUNCEMENT_READ_PERMISSIONS}>
      <AnnouncementTargetHistoryScreen
        targetType={targetType}
        targetId={targetId}
        title={title}
      />
    </RequireAnyPermission>
  );
}
