import { useCallback, useMemo, useState } from "react";
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";
import { SvgXml } from "react-native-svg";

import studentSearchSvg from "../../../../assets/icons/student-search.svg";

import { MOBILE_LIST_END_REACHED_THRESHOLD } from "@/infrastructure/query/infiniteList.config";
import { useDebounce } from "@/shared/hooks/useDebounce";
import {
  AdminEmptyState,
  AdminListRow,
  AdminSearchField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { InfiniteListFooter } from "@/shared/ui/InfiniteListFooter";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import { Colors } from "@/theme";

import type {
  AnnouncementTargetListParams,
  AnnouncementTargetOption,
  AnnouncementTargetType,
} from "../api/announcement.dto";
import type {
  AnnouncementPickerFilters,
  AnnouncementSelectedTarget,
} from "../domain/announcement.types";
import {
  TARGET_TYPE_LABELS,
  defaultSessionDateRange,
  describeTargetOption,
  disabledReasonLabel,
  formatIsoDate,
  targetKey,
  targetTypeNeedsKeyword,
} from "../domain/announcementTargets";
import { useAnnouncementTargetOptions } from "../queries/announcementQueries";

const MIN_KEYWORD_LENGTH = 2;
const SEARCH_DEBOUNCE_MS = 400;

type AnnouncementTargetPickerSheetProps = {
  visible: boolean;
  type: AnnouncementTargetType | null;
  selected: readonly AnnouncementSelectedTarget[];
  maxTargets: number;
  presentation?: "modal" | "inline";
  filters?: AnnouncementPickerFilters;
  onToggle: (option: AnnouncementTargetOption) => "LIMIT_EXCEEDED" | null;
  onClose: () => void;
};

export function AnnouncementTargetPickerSheet({
  visible,
  type,
  selected,
  maxTargets,
  presentation = "modal",
  filters,
  onToggle,
  onClose,
}: AnnouncementTargetPickerSheetProps) {
  const toast = useToast();
  const [keyword, setKeyword] = useState("");
  const debounced = useDebounce(keyword.trim(), SEARCH_DEBOUNCE_MS);
  const needsKeyword = type ? targetTypeNeedsKeyword(type) : false;
  const keywordReady = !needsKeyword || debounced.length >= MIN_KEYWORD_LENGTH;
  const range = useMemo(
    () => (type === "CLASS_SESSION" ? defaultSessionDateRange() : null),
    // Window is computed when the picker opens for this type.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [type, visible],
  );

  const params = useMemo<AnnouncementTargetListParams>(
    () => ({
      type: type ?? "BRANCH",
      keyword: debounced || undefined,
      fromDate: range?.fromDate,
      toDate: range?.toDate,
      branchId: filters?.branchId,
      courseId: filters?.courseId,
      courseScheduleId: filters?.courseScheduleId,
    }),
    [type, debounced, range, filters],
  );
  const query = useAnnouncementTargetOptions(
    params,
    visible && type !== null && type !== "TENANT" && keywordReady,
  );

  const selectedKeys = useMemo(
    () => new Set(selected.map(targetKey)),
    [selected],
  );

  const handleToggle = useCallback(
    (option: AnnouncementTargetOption) => {
      const reason = onToggle(option);
      if (reason === "LIMIT_EXCEEDED") {
        toast.show({
          message: `Chỉ chọn tối đa ${maxTargets} phạm vi.`,
          variant: "error",
        });
      }
    },
    [maxTargets, onToggle, toast],
  );

  const renderItem = useCallback(
    ({ item }: { item: AnnouncementTargetOption }) => {
      const disabled = item.selectable === false;
      const key = targetKey(item);
      return (
        <AdminListRow
          title={item.displayName}
          subtitle={
            disabled
              ? disabledReasonLabel(item.disabledReason)
              : describeTargetOption(item)
          }
          selected={disabled ? undefined : selectedKeys.has(key)}
          onPress={disabled ? undefined : () => handleToggle(item)}
        />
      );
    },
    [handleToggle, selectedKeys],
  );

  return (
    <BottomSheetWindow
      visible={visible}
      title={type ? `Chọn ${TARGET_TYPE_LABELS[type].toLowerCase()}` : "Chọn phạm vi"}
      presentation={presentation}
      heightRatio={0.8}
      scrollable={false}
      onClose={onClose}
      footer={
        <FloatingActionBar
          placement="sheet"
          actions={[
            {
              key: "done",
              label:
                selected.length > 0
                  ? `Xong (${selected.length} đã chọn)`
                  : "Xong",
              variant: "primary",
              onPress: onClose,
            },
          ]}
        />
      }
    >
      <FlatList
        data={keywordReady ? query.items : []}
        keyExtractor={targetKey}
        renderItem={renderItem}
        ItemSeparatorComponent={Separator}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        onEndReached={keywordReady ? () => void query.loadNextPage() : undefined}
        onEndReachedThreshold={MOBILE_LIST_END_REACHED_THRESHOLD}
        refreshControl={
          keywordReady ? (
            <RefreshControl
              refreshing={query.isRefreshing}
              onRefresh={() => void query.refreshFirstPage()}
              tintColor={Colors.light.primary}
              colors={[Colors.light.primary]}
            />
          ) : undefined
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <AdminSearchField
              value={keyword}
              onChangeText={setKeyword}
              placeholder="Tìm theo tên..."
            />
            {range ? (
              <ThemedText type="bodySmall" themeColor="textSecondary">
                Buổi tập từ {formatIsoDate(range.fromDate)} đến{" "}
                {formatIsoDate(range.toDate)}
              </ThemedText>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          !keywordReady ? (
            <View style={styles.searchEmptyState}>
              <SvgXml xml={studentSearchSvg} width={140} height={140} />
              <ThemedText type="subtitle" style={styles.searchEmptyTitle}>
                {type === "USER" ? "Tìm kiếm nhân sự" : "Tìm kiếm học viên"}
              </ThemedText>
              <ThemedText type="bodySmall" themeColor="textSecondary">
                Nhập ít nhất {MIN_KEYWORD_LENGTH} ký tự để tìm.
              </ThemedText>
            </View>
          ) : query.isInitialLoading ? (
            <AdminEmptyState message="Đang tải..." />
          ) : query.isError ? (
            <AdminEmptyState message="Không tải được danh sách. Kéo xuống để thử lại." />
          ) : (
            <AdminEmptyState message="Không có kết quả phù hợp." />
          )
        }
        ListFooterComponent={
          keywordReady ? (
            <InfiniteListFooter
              hasItems={query.items.length > 0}
              isLoading={query.isFetchingNextPage}
              isError={query.isLoadMoreError}
              onRetry={() => void query.retryNextPage()}
            />
          ) : undefined
        }
      />
    </BottomSheetWindow>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  header: { gap: 12, paddingTop: 16, marginBottom: 12 },
  listContent: { paddingBottom: 96 },
  separator: { height: 8 },
  searchEmptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 32,
    gap: 8,
  },
  searchEmptyTitle: {
    textAlign: "center",
  },
});
