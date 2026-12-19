import { useState } from "react";
import { FlatList, StyleSheet, View, useWindowDimensions } from "react-native";

import { useCourseCatalog } from "@/features/course/queries/courseCatalogQueries";
import { MOBILE_LIST_END_REACHED_THRESHOLD } from "@/infrastructure/query/infiniteList.config";
import { useDebounce } from "@/shared/hooks/useDebounce";
import {
  AdminEmptyState,
  AdminListRow,
  AdminSearchField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { InfiniteListFooter } from "@/shared/ui/InfiniteListFooter";
import { SkeletonCard, SkeletonList, SkeletonText } from "@/shared/ui/skeleton";
import { Colors, radii } from "@/theme";

type CoursePickerSheetProps = {
  visible: boolean;
  selectedCourseId?: string;
  onSelect: (course: {
    courseId: string;
    name: string;
    subtitle?: string;
  }) => void;
  onClose: () => void;
};

export function CoursePickerSheet({
  visible,
  selectedCourseId,
  onSelect,
  onClose,
}: CoursePickerSheetProps) {
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 250);
  const { height } = useWindowDimensions();
  const listHeight = Math.max(height * 0.52, 240);

  const query = useCourseCatalog("active", debounced, visible);
  const courses = query.courses;

  return (
    <BottomSheetWindow
      visible={visible}
      title="Chọn khóa học"
      heightRatio={0.8}
      scrollable={false}
      onClose={onClose}
    >
      <View style={styles.body}>
        <AdminSearchField
          value={search}
          onChangeText={setSearch}
          placeholder="Tìm theo tên khóa học..."
        />
        <FlatList
          style={{ height: listHeight }}
          data={courses}
          keyExtractor={(item) => item.courseId}
          keyboardShouldPersistTaps="handled"
          onEndReached={() => void query.loadNextPage()}
          onEndReachedThreshold={MOBILE_LIST_END_REACHED_THRESHOLD}
          renderItem={({ item }) => {
            const active = item.courseId === selectedCourseId;
            return (
              <AdminListRow
                title={item.courseName}
                subtitle={`Sức chứa: ${item.capacity} học viên`}
                selected={active}
                onPress={() => {
                  onSelect({
                    courseId: item.courseId,
                    name: item.courseName,
                    subtitle: item.branchName,
                  });
                  onClose();
                }}
              />
            );
          }}
          ListEmptyComponent={
            query.isLoading ? (
              <SkeletonList
                count={4}
                gap={10}
                renderItem={() => (
                  <SkeletonCard padding={14} borderRadius={radii.md}>
                    <SkeletonText
                      lines={2}
                      lineHeight={14}
                      gap={6}
                      lastLineWidth="55%"
                    />
                  </SkeletonCard>
                )}
              />
            ) : (
              <AdminEmptyState message="Không tìm thấy khóa học đang hoạt động." />
            )
          }
          ListFooterComponent={
            <InfiniteListFooter
              hasItems={courses.length > 0}
              isLoading={query.isFetchingNextPage}
              isError={query.isLoadMoreError}
              onRetry={() => void query.retryNextPage()}
            />
          }
          ItemSeparatorComponent={() => <View style={styles.sep} />}
        />
      </View>
    </BottomSheetWindow>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12, paddingTop: 12 },
  sep: { height: 8, backgroundColor: Colors.light.background },
});
