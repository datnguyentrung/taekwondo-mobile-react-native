import { useRouter, type Href } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { RefreshControl, SectionList, StyleSheet, View } from "react-native";
import { Tuning } from "reicon-react-native";

import { useAuthStore } from "@/features/authentication";
import { MOBILE_LIST_END_REACHED_THRESHOLD } from "@/infrastructure/query/infiniteList.config";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { useDebounce } from "@/shared/hooks/useDebounce";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { InfiniteListFooter } from "@/shared/ui/InfiniteListFooter";
import { SegmentedControl } from "@/shared/ui/SegmentedControl";
import { ThemedText } from "@/shared/ui/ThemedText";
import {
  AdminAddIconButton,
  AdminButton,
  AdminChip,
  AdminEmptyState,
  AdminSearchField,
  adminStyles,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors } from "@/theme";

import type {
  AnnouncementHistoryItem,
  AnnouncementHistoryParams,
  AnnouncementPublishStatus,
  AnnouncementTargetType,
} from "../api/announcement.dto";
import { AnnouncementHistoryCard } from "../components/AnnouncementHistoryCard";
import { AnnouncementHistorySkeleton } from "../components/AnnouncementSkeletons";
import { getAnnouncementDateSectionLabel } from "../domain/announcementFormat";
import { useAnnouncementAccess } from "../hooks/useAnnouncementAccess";
import { announcementDetailHref } from "../navigation/openAnnouncementComposer";
import { useAnnouncementHistory } from "../queries/announcementQueries";

type ScopeTab = "mine" | "all";

type AnnouncementSection = {
  title: string;
  data: AnnouncementHistoryItem[];
};

const TARGET_FILTER_OPTIONS: readonly {
  value: AnnouncementTargetType | undefined;
  label: string;
}[] = [
  { value: undefined, label: "Mọi phạm vi" },
  { value: "TENANT", label: "Toàn trung tâm" },
  { value: "BRANCH", label: "Cơ sở" },
  { value: "COURSE", label: "Khóa học" },
  { value: "COURSE_SCHEDULE", label: "Lịch học" },
  { value: "CLASS_SESSION", label: "Buổi tập" },
];

const STATUS_FILTER_OPTIONS: readonly {
  value: AnnouncementPublishStatus | undefined;
  label: string;
}[] = [
  { value: undefined, label: "Tất cả" },
  { value: "COMPLETED", label: "Đã gửi" },
  { value: "PROCESSING", label: "Đang gửi" },
  { value: "QUEUED", label: "Đang xếp hàng" },
  { value: "PARTIALLY_FAILED", label: "Lỗi một phần" },
  { value: "FAILED", label: "Thất bại" },
];

function groupAnnouncementsByDate(
  items: readonly AnnouncementHistoryItem[],
): AnnouncementSection[] {
  const groups = new Map<string, AnnouncementHistoryItem[]>();
  for (const item of items) {
    const label = getAnnouncementDateSectionLabel(item.publishedAt);
    const list = groups.get(label);
    if (list) {
      list.push(item);
    } else {
      groups.set(label, [item]);
    }
  }
  return Array.from(groups, ([title, data]) => ({ title, data }));
}

export default function AnnouncementManagementScreen() {
  const router = useRouter();
  const userId = useAuthStore((state) => state.user?.userId);
  const access = useAnnouncementAccess();
  const canReadAll = Boolean(access.capabilities?.canReadAll);

  const [tab, setTab] = useState<ScopeTab>("mine");
  const activeTab: ScopeTab = canReadAll ? tab : "mine";

  const [search, setSearch] = useState("");
  const keyword = useDebounce(search.trim(), 400);

  const [targetType, setTargetType] = useState<
    AnnouncementTargetType | undefined
  >();
  const [status, setStatus] = useState<AnnouncementPublishStatus | undefined>();

  const [filterVisible, setFilterVisible] = useState(false);
  const [draftTargetType, setDraftTargetType] = useState<
    AnnouncementTargetType | undefined
  >();
  const [draftStatus, setDraftStatus] = useState<
    AnnouncementPublishStatus | undefined
  >();

  const tabOptions = useMemo(
    () =>
      canReadAll
        ? ([
            { value: "mine", label: "Của tôi" },
            { value: "all", label: "Tất cả" },
          ] as const)
        : ([{ value: "mine", label: "Của tôi" }] as const),
    [canReadAll],
  );

  const filters = useMemo<AnnouncementHistoryParams>(
    () => ({
      keyword: keyword || undefined,
      targetType,
      status,
      senderUserId: activeTab === "mine" ? userId : undefined,
    }),
    [keyword, targetType, status, activeTab, userId],
  );

  const query = useAnnouncementHistory(filters);
  const sections = useMemo(
    () => groupAnnouncementsByDate(query.items),
    [query.items],
  );
  const activeFilterCount = (targetType ? 1 : 0) + (status ? 1 : 0);

  const openFilterSheet = useCallback(() => {
    setDraftTargetType(targetType);
    setDraftStatus(status);
    setFilterVisible(true);
  }, [targetType, status]);

  const applyFilters = useCallback(() => {
    setTargetType(draftTargetType);
    setStatus(draftStatus);
    setFilterVisible(false);
  }, [draftTargetType, draftStatus]);

  const resetFilters = useCallback(() => {
    setDraftTargetType(undefined);
    setDraftStatus(undefined);
    setTargetType(undefined);
    setStatus(undefined);
    setFilterVisible(false);
  }, []);

  const openItem = useCallback(
    (item: AnnouncementHistoryItem) => {
      router.push(announcementDetailHref(item.announcementId));
    },
    [router],
  );

  return (
    <StackScreenLayout
      title="Quản lý thông báo"
      scrollEnabled={false}
      refreshEnabled={false}
      contentContainerStyle={styles.content}
      rightActions={[
        {
          icon: <Tuning />,
          label: "Lọc thông báo",
          badge: activeFilterCount > 0 ? activeFilterCount : undefined,
          badgeVariant: "dot",
          onPress: openFilterSheet,
          testID: "announcement-management-filter-button",
        },
      ]}
    >
      <View style={styles.controls}>
        <SegmentedControl
          options={tabOptions}
          value={activeTab}
          onChange={setTab}
        />
        <View style={styles.searchRow}>
          <View style={styles.searchField}>
            <AdminSearchField
              value={search}
              onChangeText={setSearch}
              placeholder="Tìm kiếm thông báo..."
              clearButtonMode="while-editing"
            />
          </View>
          {access.canSend ? (
            <AdminAddIconButton
              accessibilityLabel="Tạo thông báo"
              testID="announcement-management-add-button"
              onPress={() => router.push("/announcements/create" as Href)}
            />
          ) : null}
        </View>
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.announcementId}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={ItemSeparator}
        renderSectionHeader={({ section }) => (
          <ThemedText type="caption" style={styles.sectionHeader}>
            {section.title}
          </ThemedText>
        )}
        renderItem={({ item }) => (
          <AnnouncementHistoryCard item={item} onPress={openItem} />
        )}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefreshing}
            onRefresh={() => void query.refreshFirstPage()}
            tintColor={Colors.light.primary}
            colors={[Colors.light.primary]}
          />
        }
        onEndReached={() => void query.loadNextPage()}
        onEndReachedThreshold={MOBILE_LIST_END_REACHED_THRESHOLD}
        ListEmptyComponent={
          query.isInitialLoading ? (
            <AnnouncementHistorySkeleton count={5} />
          ) : query.isError ? (
            <View style={styles.errorState}>
              <ThemedText type="bodySmall" themeColor="textSecondary">
                Không tải được danh sách thông báo.
              </ThemedText>
              <ThemedText
                type="linkPrimary"
                accessibilityRole="button"
                onPress={() => void query.refreshFirstPage()}
              >
                Thử lại
              </ThemedText>
            </View>
          ) : (
            <AdminEmptyState
              message={
                activeTab === "mine"
                  ? "Bạn chưa tạo thông báo nào."
                  : "Chưa có thông báo phù hợp bộ lọc."
              }
            />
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

      <BottomSheetWindow
        visible={filterVisible}
        title="Lọc thông báo"
        heightRatio={0.56}
        onClose={() => setFilterVisible(false)}
        footer={
          <View style={adminStyles.actions}>
            <View style={adminStyles.grow}>
              <AdminButton
                label="Đặt lại"
                variant="secondary"
                onPress={resetFilters}
              />
            </View>
            <View style={adminStyles.grow}>
              <AdminButton label="Áp dụng" onPress={applyFilters} />
            </View>
          </View>
        }
      >
        <View style={styles.sheetBody}>
          <View style={styles.filterGroup}>
            <ThemedText type="featureLabel">Phạm vi</ThemedText>
            <View style={adminStyles.chips}>
              {TARGET_FILTER_OPTIONS.map((option) => (
                <AdminChip
                  key={option.label}
                  label={option.label}
                  selected={draftTargetType === option.value}
                  onPress={() => setDraftTargetType(option.value)}
                />
              ))}
            </View>
          </View>

          <View style={styles.filterGroup}>
            <ThemedText type="featureLabel">Trạng thái</ThemedText>
            <View style={adminStyles.chips}>
              {STATUS_FILTER_OPTIONS.map((option) => (
                <AdminChip
                  key={option.label}
                  label={option.label}
                  selected={draftStatus === option.value}
                  onPress={() => setDraftStatus(option.value)}
                />
              ))}
            </View>
          </View>
        </View>
      </BottomSheetWindow>
    </StackScreenLayout>
  );
}

function ItemSeparator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  content: { flex: 1, paddingTop: 0, paddingBottom: 0 },
  controls: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 8,
    gap: 12,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  searchField: {
    flex: 1,
  },
  list: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  sectionHeader: {
    color: Colors.light.textSecondary,
    fontWeight: "600",
    marginTop: 12,
    marginBottom: 8,
  },
  separator: { height: 10 },
  errorState: { alignItems: "center", gap: 8, paddingVertical: 24 },
  sheetBody: { gap: 18, paddingBottom: 12 },
  filterGroup: { gap: 8 },
});
