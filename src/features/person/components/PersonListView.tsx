import type { ReactElement } from "react";
import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { InfoCircle, Plus, Search, Tuning } from "reicon-react-native";

import type { PersonResponse } from "@/features/person/api/person.dto";
import { PersonCreateSheet } from "@/features/person/components/PersonCreateSheet";
import { PersonListItem } from "@/features/person/components/PersonListItem";
import { MOBILE_LIST_END_REACHED_THRESHOLD } from "@/infrastructure/query/infiniteList.config";
import { DefaultHeaderActions } from "@/routes/navigation/components/DefaultHeaderActions";
import { HeaderActionButton } from "@/routes/navigation/components/HeaderActionButton";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AppIcon } from "@/shared/ui/AppIcon";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { SegmentedTabs } from "@/shared/ui/commerce/CommercePrimitives";
import { InfiniteListFooter } from "@/shared/ui/InfiniteListFooter";
import {
  FilterSheetActions,
  MultiSelectFilterContent,
  type MultiSelectFilterGroup,
} from "@/shared/ui/MultiSelectFilterContent";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors } from "@/theme";

export interface PersonListTabOption<TTab extends string> {
  readonly value: TTab;
  readonly label: string;
}

export interface PersonListViewProps<
  TItem extends { personId: string } = PersonResponse,
  TTab extends string = string,
> {
  kind: "student" | "coach";
  title: string;
  items: readonly TItem[];
  activeTab: TTab;
  tabs: readonly PersonListTabOption<TTab>[];
  onChangeTab: (tab: TTab) => void;
  searchQuery: string;
  onChangeSearchQuery: (query: string) => void;
  searchPlaceholder: string;
  searchAccessibilityLabel: string;
  createAccessibilityLabel: string;
  filterButtonTestID?: string;
  filterAccessibilityLabel: string;
  appliedFilterCount: number;
  filterGroups: readonly MultiSelectFilterGroup[];
  onOpenFilter: () => void;
  onResetFilters: () => void;
  onApplyFilters: () => void;
  isInitialLoading: boolean;
  isRefreshing: boolean;
  onRefresh: () => void;
  isFetchingNextPage?: boolean;
  isLoadMoreError?: boolean;
  onLoadMore?: () => void;
  onRetryNextPage?: () => void;
  onListLayout?: (event: any) => void;
  onListContentSizeChange?: (width: number, height: number) => void;
  emptyFilteredMessage: string;
  emptyDefaultMessage: string;
  footerNoteText: string;
  onPressItem: (item: TItem) => void;
  renderItem?: (item: TItem, onPress: () => void) => ReactElement;
}

export function PersonListView<
  TItem extends { personId: string } = PersonResponse,
  TTab extends string = string,
>({
  kind,
  title,
  items,
  activeTab,
  tabs,
  onChangeTab,
  searchQuery,
  onChangeSearchQuery,
  searchPlaceholder,
  searchAccessibilityLabel,
  createAccessibilityLabel,
  filterButtonTestID,
  filterAccessibilityLabel,
  appliedFilterCount,
  filterGroups,
  onOpenFilter,
  onResetFilters,
  onApplyFilters,
  isInitialLoading,
  isRefreshing,
  onRefresh,
  isFetchingNextPage = false,
  isLoadMoreError = false,
  onLoadMore,
  onRetryNextPage,
  onListLayout,
  onListContentSizeChange,
  emptyFilteredMessage,
  emptyDefaultMessage,
  footerNoteText,
  onPressItem,
  renderItem,
}: PersonListViewProps<TItem, TTab>) {
  const [filterVisible, setFilterVisible] = useState(false);
  const [createVisible, setCreateVisible] = useState(false);

  const handleOpenFilter = () => {
    onOpenFilter();
    setFilterVisible(true);
  };

  const handleApplyFilters = () => {
    onApplyFilters();
    setFilterVisible(false);
  };

  return (
    <>
      <StackScreenLayout
        title={title}
        scrollEnabled={false}
        refreshEnabled={false}
        rightActions={
          <>
            <HeaderActionButton
              icon={<Tuning />}
              label="Lọc"
              badge={appliedFilterCount || undefined}
              onPress={handleOpenFilter}
              testID={filterButtonTestID}
            />
            <DefaultHeaderActions />
          </>
        }
      >
        <FlatList
          data={items as TItem[]}
          keyExtractor={(item) => item.personId}
          renderItem={({ item }) =>
            renderItem ? (
              renderItem(item, () => onPressItem(item))
            ) : (
              <PersonListItem
                person={item as unknown as PersonResponse}
                onPress={() => onPressItem(item)}
              />
            )
          }
          ItemSeparatorComponent={() => <View style={styles.listGap} />}
          onLayout={onListLayout}
          onContentSizeChange={onListContentSizeChange}
          onEndReached={onLoadMore}
          onEndReachedThreshold={MOBILE_LIST_END_REACHED_THRESHOLD}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              tintColor={Colors.light.primary}
            />
          }
          showsVerticalScrollIndicator={false}
          style={styles.list}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <>
              <SegmentedTabs
                value={activeTab}
                tabs={[...tabs]}
                onChange={onChangeTab}
              />
              <View style={styles.searchRow}>
                <View style={styles.searchContainer}>
                  <AppIcon
                    icon={<Search />}
                    size={20}
                    color={Colors.light.textSecondary}
                  />
                  <TextInput
                    accessibilityLabel={searchAccessibilityLabel}
                    value={searchQuery}
                    onChangeText={onChangeSearchQuery}
                    placeholder={searchPlaceholder}
                    placeholderTextColor={Colors.light.textSecondary}
                    style={styles.searchInput}
                    returnKeyType="search"
                    clearButtonMode="while-editing"
                  />
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={createAccessibilityLabel}
                  hitSlop={8}
                  onPress={() => setCreateVisible(true)}
                  style={({ pressed }) => [
                    styles.createButton,
                    pressed && styles.createButtonPressed,
                  ]}
                >
                  <AppIcon
                    icon={<Plus />}
                    size={22}
                    color={Colors.light.surface}
                  />
                </Pressable>
              </View>
            </>
          }
          ListEmptyComponent={
            isInitialLoading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={Colors.light.primary} />
              </View>
            ) : (
              <View style={styles.emptyContainer}>
                <ThemedText type="bodySmall" style={styles.helperText}>
                  {appliedFilterCount > 0
                    ? emptyFilteredMessage
                    : emptyDefaultMessage}
                </ThemedText>
              </View>
            )
          }
          ListFooterComponent={
            <>
              <InfiniteListFooter
                hasItems={items.length > 0}
                isLoading={isFetchingNextPage}
                isError={isLoadMoreError}
                onRetry={onRetryNextPage ?? (() => {})}
              />
              <View style={styles.footerNote}>
                <AppIcon
                  icon={<InfoCircle />}
                  size={22}
                  color={Colors.light.textSecondary}
                />
                <ThemedText type="bodySmall" style={styles.helperText}>
                  {footerNoteText}
                </ThemedText>
              </View>
            </>
          }
        />
      </StackScreenLayout>

      <BottomSheetWindow
        visible={filterVisible}
        title="Lọc"
        accessibilityLabel={filterAccessibilityLabel}
        backdropAccessibilityLabel="Đóng bộ lọc"
        onClose={() => setFilterVisible(false)}
        footer={
          <FilterSheetActions
            canApply
            onReset={onResetFilters}
            onApply={handleApplyFilters}
          />
        }
      >
        <MultiSelectFilterContent groups={filterGroups} />
      </BottomSheetWindow>

      <PersonCreateSheet
        kind={kind}
        visible={createVisible}
        onClose={() => setCreateVisible(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
  },
  listContent: {
    paddingTop: 16,
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  listGap: {
    height: 12,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 20,
    marginBottom: 20,
  },
  searchContainer: {
    flex: 1,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.light.surface,
    borderRadius: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: Colors.light.divider,
  },
  createButton: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    backgroundColor: Colors.light.primary,
  },
  createButtonPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.97 }],
  },
  searchInput: {
    flex: 1,
    color: Colors.light.text,
    fontSize: 14,
    paddingVertical: 10,
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: "center",
  },
  emptyContainer: {
    paddingVertical: 24,
    alignItems: "center",
  },
  footerNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 4,
    marginTop: 20,
  },
  helperText: {
    flex: 1,
    color: Colors.light.textSecondary,
  },
});
