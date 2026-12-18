import { useRouter } from "expo-router";
import { useCallback, useMemo, type ReactElement } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";

import { MOBILE_LIST_END_REACHED_THRESHOLD } from "@/infrastructure/query/infiniteList.config";
import { AdminEmptyState } from "@/shared/ui/admin/AdministrationPrimitives";
import { InfiniteListFooter } from "@/shared/ui/InfiniteListFooter";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors } from "@/theme";

import type {
  AnnouncementHistoryItem,
  AnnouncementHistoryParams,
  AnnouncementTargetType,
} from "../api/announcement.dto";
import { announcementDetailHref } from "../navigation/openAnnouncementComposer";
import { useAnnouncementHistory } from "../queries/announcementQueries";
import { AnnouncementHistoryCard } from "./AnnouncementHistoryCard";
import { AnnouncementHistorySkeleton } from "./AnnouncementSkeletons";

type AnnouncementHistoryListProps = {
  /** Rendered above the list (summary card, tabs, search...). */
  header?: ReactElement | null;
  keyword?: string;
  /** Contextual history: only announcements that targeted this entity. */
  targetType?: AnnouncementTargetType;
  targetId?: string;
  emptyMessage?: string;
  contentContainerStyle?: object;
};

/** "Đã gửi" list: announcements the current user may read. */
export function AnnouncementHistoryList({
  header,
  keyword,
  targetType,
  targetId,
  emptyMessage,
  contentContainerStyle,
}: AnnouncementHistoryListProps) {
  const router = useRouter();
  const filters = useMemo<AnnouncementHistoryParams>(
    () => ({
      keyword: keyword || undefined,
      targetType,
      targetId: targetType ? targetId : undefined,
    }),
    [keyword, targetType, targetId],
  );
  const query = useAnnouncementHistory(filters);

  const openItem = useCallback(
    (item: AnnouncementHistoryItem) =>
      router.push(announcementDetailHref(item.announcementId)),
    [router],
  );

  return (
    <FlatList
      data={query.items}
      keyExtractor={(item) => item.announcementId}
      renderItem={({ item }) => (
        <AnnouncementHistoryCard item={item} onPress={openItem} />
      )}
      ItemSeparatorComponent={Separator}
      showsVerticalScrollIndicator={false}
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
      contentContainerStyle={contentContainerStyle}
      ListHeaderComponent={header ?? undefined}
      ListEmptyComponent={
        query.isInitialLoading ? (
          <AnnouncementHistorySkeleton />
        ) : query.isError ? (
          <View style={styles.state}>
            <ThemedText type="bodySmall" themeColor="textSecondary">
              Không tải được danh sách thông báo đã gửi.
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
          <AdminEmptyState message={emptyMessage ?? "Bạn chưa gửi thông báo nào."} />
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
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  separator: { height: 12 },
  state: { alignItems: "center", gap: 8, paddingVertical: 24 },
});
