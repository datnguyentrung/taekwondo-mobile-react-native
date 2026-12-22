import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { CourseAnnouncementScopeSheet } from "@/features/course/components/CourseAnnouncementScopeSheet";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { useDebounce } from "@/shared/hooks/useDebounce";
import {
  AdminAddIconButton,
  AdminSearchField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { ThemedText } from "@/shared/ui/ThemedText";

import {
  ANNOUNCEMENT_TARGET_TYPES,
  type AnnouncementTargetType,
} from "../api/announcement.dto";
import { AnnouncementHistoryList } from "../components/AnnouncementHistoryList";
import { courseTarget } from "../domain/announcementContextTargets";
import { useCourseAnnouncementScopes } from "../hooks/useCourseAnnouncementScopes";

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
  const [searchQuery, setSearchQuery] = useState("");
  const [isScopeSheetOpen, setIsScopeSheetOpen] = useState(false);
  const trimmedSearch = useDebounce(searchQuery.trim(), 400);

  const announcementCourseTarget = useMemo(
    () =>
      type === "COURSE" && targetId
        ? courseTarget({ courseId: targetId })
        : null,
    [type, targetId],
  );
  const { scopes: announcementScopes } = useCourseAnnouncementScopes(
    announcementCourseTarget,
  );
  const canSendCourseAnnouncement =
    type === "COURSE" && Boolean(targetId) && announcementScopes.length > 0;

  return (
    <>
      <StackScreenLayout title={title || "Thông báo đã gửi"} scrollEnabled={false}>
        {type && targetId ? (
          <AnnouncementHistoryList
            targetType={type}
            targetId={targetId}
            keyword={trimmedSearch}
            emptyMessage={
              trimmedSearch
                ? "Không tìm thấy thông báo phù hợp."
                : "Chưa có thông báo nào được gửi tới đối tượng này."
            }
            contentContainerStyle={styles.listContent}
            header={
              <View style={styles.searchRow}>
                <View style={styles.searchFieldWrap}>
                  <AdminSearchField
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder="Tìm kiếm thông báo..."
                    accessibilityLabel="Tìm kiếm thông báo"
                    clearButtonMode="while-editing"
                  />
                </View>
                {canSendCourseAnnouncement ? (
                  <AdminAddIconButton
                    accessibilityLabel="Gửi thông báo"
                    onPress={() => setIsScopeSheetOpen(true)}
                  />
                ) : null}
              </View>
            }
          />
        ) : (
          <ThemedText type="bodySmall" themeColor="textSecondary">
            Thiếu thông tin đối tượng để xem lịch sử thông báo.
          </ThemedText>
        )}
      </StackScreenLayout>

      {type === "COURSE" && targetId ? (
        <CourseAnnouncementScopeSheet
          visible={isScopeSheetOpen}
          courseId={targetId}
          scopes={announcementScopes}
          onClose={() => setIsScopeSheetOpen(false)}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  searchFieldWrap: {
    flex: 1,
  },
});
