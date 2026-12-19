import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ChevronRight, Tuning } from "reicon-react-native";
import { useRouter, type Href } from "expo-router";

import { useAuthStore } from "@/features/authentication/store/auth.store";
import { Permission } from "@/features/authorization/domain/permissions";
import { useCan } from "@/features/authorization/hooks/useAccess";
import { DefaultHeaderActions } from "@/routes/navigation/components/DefaultHeaderActions";
import { HeaderActionButton } from "@/routes/navigation/components/HeaderActionButton";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AppIcon } from "@/shared/ui/AppIcon";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import {
  FilterSheetActions,
  MultiSelectFilterContent,
  toggleMultiSelectFilterValue,
} from "@/shared/ui/MultiSelectFilterContent";
import { ThemedText } from "@/shared/ui/ThemedText";
import {
  AdminAddIconButton,
  AdminButton,
  AdminEmptyState,
  AdminInfoBanner,
  AdminSearchField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { MarketingContentSkeleton } from "../components/MarketingSkeletons";
import { Colors, activeEffect, hexToRgba, radii } from "@/theme";
import type { SocialPlatform } from "../api/socialAccounts.api";
import {
  SOCIAL_PLATFORM_META,
  SOCIAL_PLATFORM_ORDER,
  SocialPlatformBadge,
} from "../components/SocialPlatformBadge";
import { useSocialAccounts } from "../queries/socialAccountQueries";

export function MarketingSocialAccountsScreen() {
  const router = useRouter();

  const readable = useCan(Permission.MARKETING_SOCIAL_ACCOUNT_READ);
  const roleAdmin = useAuthStore(
    (s) => s.user?.roles.some((r) => r === "SUPER_ADMIN" || r === "SYSTEM_ADMIN") ?? false,
  );
  const createPermission = useCan(Permission.MARKETING_SOCIAL_ACCOUNT_CREATE);
  const canCreate = roleAdmin && createPermission;

  const list = useSocialAccounts(undefined, readable);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterVisible, setFilterVisible] = useState(false);
  const [selectedPlatforms, setSelectedPlatforms] = useState<SocialPlatform[]>([
    ...SOCIAL_PLATFORM_ORDER,
  ]);
  const [draftPlatforms, setDraftPlatforms] = useState<SocialPlatform[]>([
    ...SOCIAL_PLATFORM_ORDER,
  ]);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return list.items.filter((item) => {
      if (!selectedPlatforms.includes(item.platform)) return false;
      if (!query) return true;
      return (
        item.displayName.toLowerCase().includes(query) ||
        item.externalAccountId.toLowerCase().includes(query) ||
        SOCIAL_PLATFORM_META[item.platform].label.toLowerCase().includes(query)
      );
    });
  }, [list.items, searchQuery, selectedPlatforms]);

  const groupedSections = useMemo(
    () =>
      SOCIAL_PLATFORM_ORDER.map((platform) => ({
        platform,
        label: SOCIAL_PLATFORM_META[platform].label,
        items: filteredItems.filter((item) => item.platform === platform),
      })).filter((section) => section.items.length > 0),
    [filteredItems],
  );

  if (!readable) {
    return (
      <StackScreenLayout title="Kênh quản lý">
        <View style={styles.permissionBox}>
          <AdminEmptyState message="Bạn chưa có quyền xem danh sách kênh quản lý." />
        </View>
      </StackScreenLayout>
    );
  }

  return (
    <StackScreenLayout
      title="Kênh quản lý"
      refreshing={list.isRefreshing}
      onRefresh={list.refreshFirstPage}
      rightActions={[
        <HeaderActionButton
          key="filter"
          icon={<Tuning />}
          label="Lọc nền tảng"
          onPress={() => {
            setDraftPlatforms(selectedPlatforms);
            setFilterVisible(true);
          }}
        />,
        <DefaultHeaderActions key="default-header-actions" />,
      ]}
      contentContainerStyle={styles.scrollContent}
    >
      {/* Thanh tìm kiếm + nút thêm kênh mới */}
      <View style={styles.searchRow}>
        <View style={styles.searchFieldWrap}>
          <AdminSearchField
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Tìm kiếm kênh..."
            clearButtonMode="while-editing"
          />
        </View>
        {canCreate ? (
          <AdminAddIconButton
            onPress={() => router.push("/marketing/social-accounts/create" as Href)}
            accessibilityLabel="Thêm kênh mới"
          />
        ) : null}
      </View>

      <ThemedText type="caption" style={styles.summaryText}>
        {filteredItems.length} kênh · {groupedSections.length} nền tảng
      </ThemedText>

      {list.isInitialLoading ? (
        <MarketingContentSkeleton />
      ) : list.isError ? (
        <View style={styles.errorState}>
          <AdminInfoBanner tone="warning">
            Không thể tải danh sách kênh quản lý.
          </AdminInfoBanner>
          <AdminButton label="Thử lại" variant="secondary" onPress={() => void list.refetch()} />
        </View>
      ) : groupedSections.length === 0 ? (
        <AdminEmptyState
          message={
            searchQuery.trim()
              ? "Không tìm thấy kênh phù hợp."
              : "Chưa có kênh quản lý nào."
          }
        />
      ) : (
        <View style={styles.sectionsList}>
          {groupedSections.map((section) => (
            <View key={section.platform} style={styles.groupSection}>
              <ThemedText type="featureLabel" style={styles.groupTitle}>
                {section.label} ({section.items.length})
              </ThemedText>

              <View style={styles.groupCard}>
                {section.items.map((account, idx) => {
                  const statusColor = !account.active
                    ? Colors.light.textSecondary
                    : account.hasToken
                      ? Colors.light.success
                      : Colors.light.error;
                  const statusLabel = !account.active
                    ? "Đã tắt"
                    : account.hasToken
                      ? "Đã kết nối"
                      : "Mất kết nối";

                  return (
                    <Pressable
                      key={account.marketingSocialAccountId}
                      accessibilityRole="button"
                      onPress={() =>
                        router.push(
                          `/marketing/social-accounts/${account.marketingSocialAccountId}` as Href,
                        )
                      }
                      style={({ pressed }) => [
                        styles.channelRow,
                        idx > 0 && styles.channelRowBorder,
                        activeEffect(pressed, "pressedHighlight"),
                      ]}
                    >
                      <SocialPlatformBadge
                        platform={account.platform}
                        shape="rounded"
                        size={42}
                      />

                      <View style={styles.channelCopy}>
                        <ThemedText type="featureLabel" numberOfLines={1}>
                          {account.displayName}
                        </ThemedText>
                        <ThemedText type="caption" style={styles.mutedText}>
                          {account.marketingTeamIds.length} nhóm quản lý
                        </ThemedText>
                        <View style={styles.statusRow}>
                          <View
                            style={[styles.statusDot, { backgroundColor: statusColor }]}
                          />
                          <ThemedText
                            type="caption"
                            style={[styles.statusText, { color: statusColor }]}
                          >
                            {statusLabel}
                          </ThemedText>
                        </View>
                      </View>

                      <AppIcon
                        icon={<ChevronRight />}
                        size={18}
                        color={Colors.light.textSecondary}
                      />
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}
        </View>
      )}

      {list.hasNextPage ? (
        <AdminButton
          label={list.isFetchingNextPage ? "Đang tải..." : "Tải thêm kênh"}
          variant="secondary"
          disabled={list.isFetchingNextPage}
          onPress={() => void list.loadNextPage()}
        />
      ) : null}

      {/* Bộ lọc nền tảng */}
      <BottomSheetWindow
        visible={filterVisible}
        title="Lọc kênh quản lý"
        accessibilityLabel="Lọc kênh quản lý"
        backdropAccessibilityLabel="Đóng lọc kênh quản lý"
        onClose={() => {
          setDraftPlatforms(selectedPlatforms);
          setFilterVisible(false);
        }}
        footer={
          <FilterSheetActions
            canApply={draftPlatforms.length > 0}
            onReset={() => setDraftPlatforms([...SOCIAL_PLATFORM_ORDER])}
            onApply={() => {
              setSelectedPlatforms(draftPlatforms);
              setFilterVisible(false);
            }}
          />
        }
      >
        <MultiSelectFilterContent
          groups={[
            {
              key: "platform",
              title: "Nền tảng",
              options: SOCIAL_PLATFORM_ORDER.map((p) => ({
                value: p,
                label: SOCIAL_PLATFORM_META[p].label,
              })),
              selectedValues: draftPlatforms,
              onToggle: (val) =>
                setDraftPlatforms((prev) =>
                  toggleMultiSelectFilterValue(prev, val as SocialPlatform),
                ),
              onSelectAll: () => setDraftPlatforms([...SOCIAL_PLATFORM_ORDER]),
              onClear: () => setDraftPlatforms([]),
            },
          ]}
        />
      </BottomSheetWindow>
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 16,
  },
  permissionBox: {
    padding: 16,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  searchFieldWrap: {
    flex: 1,
  },
  summaryText: {
    color: Colors.light.textSecondary,
  },
  errorState: {
    gap: 12,
  },
  sectionsList: {
    gap: 16,
  },
  groupSection: {
    gap: 8,
  },
  groupTitle: {
    color: Colors.light.textSecondary,
  },
  groupCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.7),
    overflow: "hidden",
  },
  channelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  channelRowBorder: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.light.divider,
  },
  channelCopy: {
    flex: 1,
    gap: 2,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 2,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontWeight: "600",
  },
  mutedText: {
    color: Colors.light.textSecondary,
  },
});
