import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";

import { MOBILE_LIST_END_REACHED_THRESHOLD } from "@/infrastructure/query/infiniteList.config";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { InfiniteListFooter } from "@/shared/ui/InfiniteListFooter";
import { ThemedText } from "@/shared/ui/ThemedText";
import { AdminChip, AdminEmptyState } from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors } from "@/theme";

import { ScheduledAnnouncementListSkeleton } from "../components/AnnouncementSkeletons";

import type {
  ScheduledAnnouncement,
  ScheduledAnnouncementStatus,
} from "../api/announcement.dto";
import { ScheduledAnnouncementCard } from "../components/ScheduledAnnouncementCard";
import { SCHEDULED_STATUS_LABELS } from "../domain/announcementSchedule";
import { scheduledAnnouncementHref } from "../navigation/openAnnouncementComposer";
import { useScheduledAnnouncements } from "../queries/announcementQueries";

const FILTERS: (ScheduledAnnouncementStatus | undefined)[] = [
  undefined,
  "SCHEDULED",
  "SENT",
  "FAILED",
  "CANCELED",
];

/** "Đã hẹn giờ": the user's scheduled announcements with a status filter. */
export default function ScheduledAnnouncementListScreen() {
  const router = useRouter();
  const [status, setStatus] = useState<ScheduledAnnouncementStatus | undefined>();
  const query = useScheduledAnnouncements(status);
  const open = useCallback(
    (item: ScheduledAnnouncement) => router.push(scheduledAnnouncementHref(item.scheduleId)),
    [router],
  );
  return (
    <StackScreenLayout title="Đã hẹn giờ" scrollEnabled={false}>
      <View style={styles.filters}>
        {FILTERS.map((value) => (
          <AdminChip
            key={value ?? "ALL"}
            label={value ? SCHEDULED_STATUS_LABELS[value] : "Tất cả"}
            selected={status === value}
            onPress={() => setStatus(value)}
          />
        ))}
      </View>
      <FlatList
        data={query.items}
        keyExtractor={(item) => item.scheduleId}
        renderItem={({ item }) => <ScheduledAnnouncementCard item={item} onPress={open} />}
        ItemSeparatorComponent={Separator}
        contentContainerStyle={styles.list}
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
          query.isError ? (
            <View style={styles.state}>
              <ThemedText type="bodySmall" themeColor="textSecondary">
                Không tải được danh sách hẹn giờ.
              </ThemedText>
              <ThemedText
                type="linkPrimary"
                accessibilityRole="button"
                onPress={() => void query.refreshFirstPage()}
              >
                Thử lại
              </ThemedText>
            </View>
          ) : query.isInitialLoading ? <ScheduledAnnouncementListSkeleton /> : (
            <AdminEmptyState message="Chưa có thông báo hẹn giờ nào." />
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
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 8, padding: 16, paddingBottom: 0 },
  list: { padding: 16, paddingBottom: 32 },
  separator: { height: 12 },
  state: { alignItems: "center", gap: 8, paddingVertical: 24 },
});
