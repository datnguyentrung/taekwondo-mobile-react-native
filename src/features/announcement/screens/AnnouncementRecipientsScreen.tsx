import { useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";

import { MOBILE_LIST_END_REACHED_THRESHOLD } from "@/infrastructure/query/infiniteList.config";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { useDebounce } from "@/shared/hooks/useDebounce";
import { InfiniteListFooter } from "@/shared/ui/InfiniteListFooter";
import { SegmentedControl } from "@/shared/ui/SegmentedControl";
import {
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

  return (
    <StackScreenLayout
      title="Danh sách người nhận"
      scrollEnabled={false}
      refreshEnabled={false}
      contentContainerStyle={styles.content}
    >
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
        ListHeaderComponent={
          <View style={styles.filters}>
            <AdminSearchField
              value={search}
              onChangeText={setSearch}
              placeholder="Tìm theo tên người nhận..."
            />
            <SegmentedControl
              value={readFilter}
              options={READ_OPTIONS}
              onChange={setReadFilter}
            />
            <View style={adminStyles.chips}>
              <AdminChip
                label="Tất cả"
                selected={pushStatus === undefined}
                onPress={() => setPushStatus(undefined)}
              />
              {PUSH_FILTERS.map((status) => (
                <AdminChip
                  key={status}
                  label={PUSH_STATUS_LABELS[status]}
                  selected={pushStatus === status}
                  onPress={() =>
                    setPushStatus(pushStatus === status ? undefined : status)
                  }
                />
              ))}
            </View>
            <View style={adminStyles.chips}>
              <AdminChip
                label="Mọi nhóm"
                selected={audience === undefined}
                onPress={() => setAudience(undefined)}
              />
              {AUDIENCE_FILTERS.map((item) => (
                <AdminChip
                  key={item}
                  label={AUDIENCE_LABELS[item]}
                  selected={audience === item}
                  onPress={() =>
                    setAudience(audience === item ? undefined : item)
                  }
                />
              ))}
            </View>
          </View>
        }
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
    </StackScreenLayout>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  content: { flex: 1, paddingTop: 0, paddingBottom: 0 },
  list: {
    flexGrow: 1,
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  filters: { gap: 12, marginBottom: 12 },
  separator: { height: 10 },
});
