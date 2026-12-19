import { useMemo, useState, type ReactNode } from "react";
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import {
  MOBILE_LIST_END_REACHED_THRESHOLD,
  MOBILE_LIST_SEARCH_DEBOUNCE_MS,
} from "@/infrastructure/query/infiniteList.config";
import { useShortListPrefetch } from "@/infrastructure/query/useShortListPrefetch";
import { useDebounce } from "@/shared/hooks/useDebounce";
import { InfiniteListFooter } from "@/shared/ui/InfiniteListFooter";
import {
  AdminEmptyState,
  AdminSearchField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors } from "@/theme";

import type { UserSimpleResponse } from "../api/user.dto";
import type { UserStatus } from "../constants/user.constants";
import { useUsers } from "../queries/userQueries";
import { UserAccountRow } from "./UserAdministrationPrimitives";
import { UserListSkeleton } from "./UserSkeletons";

export interface UserAccountListProps {
  status?: UserStatus;
  selectedUserId?: string | null;
  onSelectUser: (user: UserSimpleResponse) => void;
  showAvatar?: boolean;
  showStatus?: boolean;
  searchPlaceholder?: string;
  emptyMessage?: string;
  headerTop?: ReactNode;
  searchRightAction?: ReactNode;
  headerBottom?: (totalElements: number) => ReactNode;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  onTotalElementsChange?: (total: number) => void;
}

export function UserAccountList({
  status,
  selectedUserId,
  onSelectUser,
  showAvatar = false,
  showStatus = false,
  searchPlaceholder = "Tìm số điện thoại hoặc tên hồ sơ",
  emptyMessage = "Không tìm thấy người dùng phù hợp",
  headerTop,
  searchRightAction,
  headerBottom,
  style,
  contentContainerStyle,
}: UserAccountListProps) {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(
    search.trim(),
    MOBILE_LIST_SEARCH_DEBOUNCE_MS,
  );

  const queryParams = useMemo(
    () => ({
      ...(status ? { status } : {}),
      ...(debouncedSearch ? { search: debouncedSearch } : {}),
    }),
    [debouncedSearch, status],
  );
  const users = useUsers(queryParams);
  const items = users.items;

  const shortListPrefetch = useShortListPrefetch({
    identity: `${status ?? "all"}:${debouncedSearch || "all"}`,
    hasNextPage: users.hasNextPage,
    isFetchingNextPage: users.isFetchingNextPage,
    loadNextPage: users.loadNextPage,
  });

  return (
    <FlatList
      data={items}
      keyExtractor={(item) => item.userId}
      renderItem={({ item }) => (
        <UserAccountRow
          user={item}
          showAvatar={showAvatar}
          showStatus={showStatus}
          selected={
            selectedUserId !== undefined
              ? item.userId === selectedUserId
              : undefined
          }
          onPress={() => onSelectUser(item)}
        />
      )}
      onLayout={shortListPrefetch.onLayout}
      onContentSizeChange={shortListPrefetch.onContentSizeChange}
      onEndReached={() => {
        void users.loadNextPage();
      }}
      onEndReachedThreshold={MOBILE_LIST_END_REACHED_THRESHOLD}
      refreshControl={
        <RefreshControl
          refreshing={users.isRefreshing}
          onRefresh={() => {
            void users.refreshFirstPage();
          }}
          tintColor={Colors.light.primary}
          colors={[Colors.light.primary]}
        />
      }
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={[styles.list, style]}
      contentContainerStyle={[styles.listContent, contentContainerStyle]}
      ListHeaderComponent={
        <View style={styles.header}>
          {headerTop}
          <View style={styles.searchRow}>
            <View style={styles.searchFieldWrap}>
              <AdminSearchField
                value={search}
                onChangeText={setSearch}
                placeholder={searchPlaceholder}
              />
            </View>
            {searchRightAction}
          </View>
          {headerBottom ? headerBottom(users.totalElements) : null}
        </View>
      }
      ListEmptyComponent={
        users.isInitialLoading ? (
          <UserListSkeleton count={5} />
        ) : (
          <AdminEmptyState message={emptyMessage} />
        )
      }
      ListFooterComponent={
        <InfiniteListFooter
          hasItems={items.length > 0}
          isLoading={users.isFetchingNextPage}
          isError={users.isLoadMoreError}
          onRetry={() => {
            void users.retryNextPage();
          }}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 32,
  },
  header: {
    gap: 16,
    marginBottom: 16,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  searchFieldWrap: {
    flex: 1,
  },
});
