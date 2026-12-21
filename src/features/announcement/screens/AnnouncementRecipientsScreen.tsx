import { useCallback, useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { Tuning } from "reicon-react-native";

import { MOBILE_LIST_END_REACHED_THRESHOLD } from "@/infrastructure/query/infiniteList.config";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { useDebounce } from "@/shared/hooks/useDebounce";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { InfiniteListFooter } from "@/shared/ui/InfiniteListFooter";
import { SegmentedControl } from "@/shared/ui/SegmentedControl";
import { ThemedText } from "@/shared/ui/ThemedText";
import {
  AdminButton,
  AdminChip,
  AdminEmptyState,
  AdminSearchField,
  adminStyles,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors } from "@/theme";

import type {
  AnnouncementPushStatus,
  AnnouncementRecipientParams,
  AnnouncementRequestableAudience,
} from "../api/announcement.dto";
import { AnnouncementRecipientRow } from "../components/AnnouncementRecipientRow";
import { AnnouncementHistorySkeleton } from "../components/AnnouncementSkeletons";
import { AUDIENCE_LABELS } from "../domain/announcementAudience";
import { PUSH_STATUS_LABELS } from "../domain/announcementFormat";
import { useAnnouncementRecipients } from "../queries/announcementQueries";

type ReadFilter = "all" | "unread" | "read";

const READ_OPTIONS: readonly { value: ReadFilter; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "unread", label: "Chưa đọc" },
  { value: "read", label: "Đã đọc" },
];

const PUSH_FILTERS: readonly AnnouncementPushStatus[] = [
  "ACCEPTED",
  "FAILED",
  "SKIPPED",
  "PENDING",
];
const AUDIENCE_FILTERS: readonly AnnouncementRequestableAudience[] = [
  "STUDENT",
  "GUARDIAN",
  "STAFF",
];

type AnnouncementRecipientsScreenProps = {
  announcementId?: string;
  /** Route param: "false" opens straight on the unread tab. */
  initialRead?: string;
};

export default function AnnouncementRecipientsScreen({
  announcementId,
  initialRead,
}: AnnouncementRecipientsScreenProps) {
  const [readFilter, setReadFilter] = useState<ReadFilter>(
    initialRead === "false"
      ? "unread"
      : initialRead === "true"
        ? "read"
        : "all",
  );
  const [pushStatus, setPushStatus] = useState<
    AnnouncementPushStatus | undefined
  >();
  const [audience, setAudience] = useState<
    AnnouncementRequestableAudience | undefined
  >();
  const [filterVisible, setFilterVisible] = useState(false);
  const [draftPushStatus, setDraftPushStatus] = useState<
    AnnouncementPushStatus | undefined
  >();
  const [draftAudience, setDraftAudience] = useState<
    AnnouncementRequestableAudience | undefined
  >();
  const [search, setSearch] = useState("");
  const keyword = useDebounce(search.trim(), 400);

  const filters = useMemo<AnnouncementRecipientParams>(
    () => ({
      keyword: keyword || undefined,
      read: readFilter === "all" ? undefined : readFilter === "read",
      pushStatus,
      audienceType: audience,
    }),
    [keyword, readFilter, pushStatus, audience],
  );
  const query = useAnnouncementRecipients(announcementId, filters);
  const activeFilterCount = (pushStatus ? 1 : 0) + (audience ? 1 : 0);

  const openFilterSheet = useCallback(() => {
    setDraftPushStatus(pushStatus);
    setDraftAudience(audience);
    setFilterVisible(true);
  }, [pushStatus, audience]);

  const applyFilters = useCallback(() => {
    setPushStatus(draftPushStatus);
    setAudience(draftAudience);
    setFilterVisible(false);
  }, [draftPushStatus, draftAudience]);

  const resetFilters = useCallback(() => {
    setDraftPushStatus(undefined);
    setDraftAudience(undefined);
    setPushStatus(undefined);
    setAudience(undefined);
    setFilterVisible(false);
  }, []);

  return (
    <StackScreenLayout
      title="Danh sách người nhận"
      scrollEnabled={false}
      refreshEnabled={false}
      contentContainerStyle={styles.content}
      rightActions={[
        {
          icon: <Tuning />,
          label: "Lọc người nhận",
          badge: activeFilterCount > 0 ? activeFilterCount : undefined,
          badgeVariant: "dot",
          onPress: openFilterSheet,
          testID: "announcement-recipients-filter-button",
        },
      ]}
    >
      <View style={styles.controls}>
        <SegmentedControl
          value={readFilter}
          options={READ_OPTIONS}
          onChange={setReadFilter}
        />
        <AdminSearchField
          value={search}
          onChangeText={setSearch}
          placeholder="Tìm theo tên người nhận..."
          clearButtonMode="while-editing"
        />
      </View>

      <FlatList
        data={query.items}
        keyExtractor={(item) => item.recipientId}
        renderItem={({ item }) => <AnnouncementRecipientRow item={item} />}
        ItemSeparatorComponent={Separator}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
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
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          query.isInitialLoading ? (
            <AnnouncementHistorySkeleton count={5} />
          ) : query.isError ? (
            <AdminEmptyState message="Không tải được danh sách người nhận." />
          ) : (
            <AdminEmptyState message="Không có người nhận phù hợp bộ lọc." />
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
        title="Lọc người nhận"
        heightRatio={0.5}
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
            <ThemedText type="featureLabel">Trạng thái push</ThemedText>
            <View style={adminStyles.chips}>
              <AdminChip
                label="Tất cả"
                selected={draftPushStatus === undefined}
                onPress={() => setDraftPushStatus(undefined)}
              />
              {PUSH_FILTERS.map((status) => (
                <AdminChip
                  key={status}
                  label={PUSH_STATUS_LABELS[status]}
                  selected={draftPushStatus === status}
                  onPress={() =>
                    setDraftPushStatus(
                      draftPushStatus === status ? undefined : status,
                    )
                  }
                />
              ))}
            </View>
          </View>

          <View style={styles.filterGroup}>
            <ThemedText type="featureLabel">Đối tượng nhận</ThemedText>
            <View style={adminStyles.chips}>
              <AdminChip
                label="Mọi nhóm"
                selected={draftAudience === undefined}
                onPress={() => setDraftAudience(undefined)}
              />
              {AUDIENCE_FILTERS.map((item) => (
                <AdminChip
                  key={item}
                  label={AUDIENCE_LABELS[item]}
                  selected={draftAudience === item}
                  onPress={() =>
                    setDraftAudience(draftAudience === item ? undefined : item)
                  }
                />
              ))}
            </View>
          </View>
        </View>
      </BottomSheetWindow>
    </StackScreenLayout>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  content: { flex: 1, paddingTop: 0, paddingBottom: 0 },
  controls: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 12,
    gap: 12,
  },
  list: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  separator: { height: 10 },
  sheetBody: { gap: 18, paddingBottom: 12 },
  filterGroup: { gap: 8 },
});
