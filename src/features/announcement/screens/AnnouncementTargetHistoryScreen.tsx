import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { ThemedText } from "@/shared/ui/ThemedText";

import {
  ANNOUNCEMENT_TARGET_TYPES,
  type AnnouncementTargetType,
} from "../api/announcement.dto";
import { AnnouncementHistoryList } from "../components/AnnouncementHistoryList";

type AnnouncementTargetHistoryScreenProps = {
  targetType?: string;
  targetId?: string;
  title?: string;
};

function parseTargetType(value?: string): AnnouncementTargetType | undefined {
  return ANNOUNCEMENT_TARGET_TYPES.find((type) => type === value);
}

/** History of announcements sent to one entity (course, branch, session...). */
export default function AnnouncementTargetHistoryScreen({
  targetType,
  targetId,
  title,
}: AnnouncementTargetHistoryScreenProps) {
  const type = parseTargetType(targetType);
  return (
    <StackScreenLayout title={title || "Thông báo đã gửi"} scrollEnabled={false}>
      {type && targetId ? (
        <AnnouncementHistoryList
          targetType={type}
          targetId={targetId}
          emptyMessage="Chưa có thông báo nào được gửi tới đối tượng này."
          contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        />
      ) : (
        <ThemedText type="bodySmall" themeColor="textSecondary">
          Thiếu thông tin đối tượng để xem lịch sử thông báo.
        </ThemedText>
      )}
    </StackScreenLayout>
  );
}
