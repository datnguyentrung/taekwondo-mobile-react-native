import { useCallback, useMemo, useState } from "react";
import { FlatList, StyleSheet, View, useWindowDimensions } from "react-native";

import { MOBILE_LIST_END_REACHED_THRESHOLD } from "@/infrastructure/query/infiniteList.config";
import { useDebounce } from "@/shared/hooks/useDebounce";
import {
  AdminButton,
  AdminEmptyState,
  AdminListRow,
  AdminSearchField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { InfiniteListFooter } from "@/shared/ui/InfiniteListFooter";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";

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
  const { height } = useWindowDimensions();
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

  const listHeight = Math.round(height * 0.8) - 60 - 150;

  return (
    <BottomSheetWindow
      visible={visible}
      title={type ? `Chọn ${TARGET_TYPE_LABELS[type].toLowerCase()}` : "Chọn phạm vi"}
      presentation={presentation}
      heightRatio={0.8}
      scrollable={false}
      onClose={onClose}
    >
      <View style={styles.body}>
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
        {!keywordReady ? (
          <AdminEmptyState
            message={`Nhập ít nhất ${MIN_KEYWORD_LENGTH} ký tự để tìm.`}
          />
        ) : (
          <FlatList
            style={{ height: Math.max(listHeight, 200) }}
            data={query.items}
            keyExtractor={targetKey}
            renderItem={renderItem}
            keyboardShouldPersistTaps="handled"
            onEndReached={() => void query.loadNextPage()}
            onEndReachedThreshold={MOBILE_LIST_END_REACHED_THRESHOLD}
            ListEmptyComponent={
              query.isInitialLoading ? (
                <AdminEmptyState message="Đang tải..." />
              ) : query.isError ? (
                <AdminEmptyState message="Không tải được danh sách. Kéo xuống để thử lại." />
              ) : (
                <AdminEmptyState message="Không có kết quả phù hợp." />
              )
            }
            ListFooterComponent={
              <InfiniteListFooter
                hasItems={query.items.length > 0}
                isLoading={query.isFetchingNextPage}
                isError={query.isLoadMoreError}
                onRetry={() => void query.retryNextPage()}
              />
            }
          />
        )}
        <AdminButton
          label={selected.length > 0 ? `Xong (${selected.length} đã chọn)` : "Xong"}
          onPress={onClose}
        />
      </View>
    </BottomSheetWindow>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12 },
});
