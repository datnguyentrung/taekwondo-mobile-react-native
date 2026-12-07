import { useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";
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
import { useToast } from "@/shared/ui/Toast";
import {
  AdminAddIconButton,
  AdminButton,
  AdminChip,
  AdminEmptyState,
  AdminField,
  AdminInfoBanner,
  AdminLoadingState,
  AdminSearchField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors, activeEffect, hexToRgba, radii } from "@/theme";
import type { SocialAccount, SocialPlatform } from "../api/socialAccounts.api";
import {
  SOCIAL_PLATFORM_META,
  SOCIAL_PLATFORM_ORDER,
  SocialPlatformBadge,
} from "../components/SocialPlatformBadge";
import {
  useMarketingTeamOptions,
  useSocialAccountActions,
  useSocialAccounts,
} from "../queries/socialAccountQueries";

export function MarketingSocialAccountsScreen() {
  const router = useRouter();
  const toast = useToast();

  const readable = useCan(Permission.MARKETING_SOCIAL_ACCOUNT_READ);
  const roleAdmin = useAuthStore(
    (s) => s.user?.roles.some((r) => r === "SUPER_ADMIN" || r === "SYSTEM_ADMIN") ?? false,
  );
  const createPermission = useCan(Permission.MARKETING_SOCIAL_ACCOUNT_CREATE);
  const updatePermission = useCan(Permission.MARKETING_SOCIAL_ACCOUNT_UPDATE);
  const canCreate = roleAdmin && createPermission;
  const canUpdate = roleAdmin && updatePermission;

  const list = useSocialAccounts(undefined, readable);
  const teams = useMarketingTeamOptions(roleAdmin);
  const actions = useSocialAccountActions();

  const [searchQuery, setSearchQuery] = useState("");
  const [filterVisible, setFilterVisible] = useState(false);
  const [selectedPlatforms, setSelectedPlatforms] = useState<SocialPlatform[]>([
    ...SOCIAL_PLATFORM_ORDER,
  ]);
  const [draftPlatforms, setDraftPlatforms] = useState<SocialPlatform[]>([
    ...SOCIAL_PLATFORM_ORDER,
  ]);

  const [editing, setEditing] = useState<SocialAccount | null>(null);
  const [editName, setEditName] = useState("");
  const [editTeams, setEditTeams] = useState<string[]>([]);
  const [editToken, setEditToken] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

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

  const openEditSheet = (account: SocialAccount) => {
    setEditing(account);
    setEditName(account.displayName);
    setEditTeams(account.marketingTeamIds);
    setEditToken("");
    setEditError(null);
  };

  const closeEditSheet = () => {
    if (actions.busy) return;
    setEditToken("");
    setEditError(null);
    setEditing(null);
  };

  const handleSaveEdit = async () => {
    if (!editing || !editName.trim()) return;
    setEditError(null);
    try {
      const saved = await actions.save(editing.marketingSocialAccountId, {
        platform: editing.platform,
        externalAccountId: editing.externalAccountId,
        displayName: editName.trim(),
        marketingTeamIds: editTeams,
      });
      setEditing(saved);
      if (editToken.trim()) {
        const tokenValue = editToken.trim();
        setEditToken("");
        await actions.token(saved.marketingSocialAccountId, tokenValue);
      }
      toast.show({ message: "Đã cập nhật kênh quản lý", variant: "success" });
      setEditing(null);
    } catch (err) {
      setEditError(
        err instanceof Error
          ? err.message
          : "Không thể lưu thay đổi. Vui lòng kiểm tra thông tin và thử lại.",
      );
    }
  };

  const handleVerifyAccount = async (account: SocialAccount) => {
    try {
      const result = await actions.verify(account.marketingSocialAccountId);
      const isOk = result.status === "VERIFIED";
      toast.show({
        message: isOk
          ? "Kết nối kênh hợp lệ"
          : `Kiểm tra thất bại: ${[result.status, result.detail].filter(Boolean).join(" · ")}`,
        variant: isOk ? "success" : "error",
      });
    } catch {
      toast.show({ message: "Không thể kiểm tra kết nối", variant: "error" });
    }
  };

  const handleToggleActive = async (account: SocialAccount) => {
    try {
      const updated = await actions.status(
        account.marketingSocialAccountId,
        !account.active,
      );
      setEditing(updated);
      toast.show({
        message: updated.active ? "Đã bật kênh" : "Đã tắt kênh",
        variant: "success",
      });
    } catch {
      toast.show({ message: "Không thể đổi trạng thái kênh", variant: "error" });
    }
  };

  const handleDeleteToken = (account: SocialAccount) => {
    Alert.alert(
      "Xóa token?",
      "Các bài đăng của kênh sẽ ngừng đồng bộ cho đến khi bạn nhập lại token.",
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Xóa",
          style: "destructive",
          onPress: () => {
            setEditToken("");
            void actions
              .token(account.marketingSocialAccountId, null)
              .then((updated) => {
                setEditing(updated);
                toast.show({ message: "Đã xóa token kênh", variant: "success" });
              })
              .catch(() => setEditError("Không thể xóa token."));
          },
        },
      ],
    );
  };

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
        <AdminLoadingState />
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
                      : Colors.light.warning;
                  const statusLabel = !account.active
                    ? "Đã tắt"
                    : account.hasToken
                      ? "Đã kết nối"
                      : "Chưa có token";

                  return (
                    <Pressable
                      key={account.marketingSocialAccountId}
                      accessibilityRole="button"
                      onPress={() => openEditSheet(account)}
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

      {/* Chi tiết / Cấu hình kênh */}
      <BottomSheetWindow
        visible={Boolean(editing)}
        title={editing ? editing.displayName : "Cấu hình kênh"}
        accessibilityLabel="Cấu hình kênh quản lý"
        backdropAccessibilityLabel="Đóng cấu hình kênh"
        onClose={closeEditSheet}
        footer={
          editing && canUpdate ? (
            <AdminButton
              label="Lưu thay đổi"
              variant="primary"
              disabled={!editName.trim() || actions.busy}
              loading={actions.busy}
              onPress={() => void handleSaveEdit()}
            />
          ) : undefined
        }
      >
        {editing ? (
          <View style={styles.editSheetContent}>
            <View style={styles.editIdentityRow}>
              <SocialPlatformBadge
                platform={editing.platform}
                shape="rounded"
                size={40}
              />
              <View style={styles.editIdentityCopy}>
                <ThemedText type="featureLabel">
                  {SOCIAL_PLATFORM_META[editing.platform].label}
                </ThemedText>
                <ThemedText type="caption" style={styles.mutedText}>
                  ID: {editing.externalAccountId}
                </ThemedText>
              </View>
            </View>

            {editError ? (
              <AdminInfoBanner tone="warning">{editError}</AdminInfoBanner>
            ) : null}

            <AdminField
              label="Tên hiển thị"
              value={editName}
              onChangeText={setEditName}
              editable={canUpdate && !actions.busy}
              placeholder="Nhập tên kênh"
            />

            <View style={styles.fieldSection}>
              <ThemedText type="featureLabel">Nhóm quản lý</ThemedText>
              <View style={styles.chipRow}>
                {teams.items.map((team) => {
                  const isSelected = editTeams.includes(team.marketingTeamId);
                  return (
                    <AdminChip
                      key={team.marketingTeamId}
                      label={team.name}
                      selected={isSelected}
                      onPress={
                        canUpdate && !actions.busy
                          ? () =>
                              setEditTeams((prev) =>
                                prev.includes(team.marketingTeamId)
                                  ? prev.filter((id) => id !== team.marketingTeamId)
                                  : [...prev, team.marketingTeamId],
                              )
                          : undefined
                      }
                    />
                  );
                })}
              </View>
            </View>

            {canUpdate ? (
              <>
                <AdminField
                  label="Cập nhật Access Token (để trống nếu giữ nguyên)"
                  value={editToken}
                  onChangeText={setEditToken}
                  editable={!actions.busy}
                  secureTextEntry
                  placeholder="Nhập token mới..."
                />

                <View style={styles.quickActionsRow}>
                  <AdminButton
                    label="Kiểm tra kết nối"
                    variant="secondary"
                    disabled={actions.busy}
                    onPress={() => void handleVerifyAccount(editing)}
                    style={styles.quickActionBtn}
                  />
                  <AdminButton
                    label={editing.active ? "Tạm tắt kênh" : "Bật lại kênh"}
                    variant="secondary"
                    disabled={actions.busy}
                    onPress={() => void handleToggleActive(editing)}
                    style={styles.quickActionBtn}
                  />
                </View>

                {editing.hasToken ? (
                  <AdminButton
                    label="Xóa token hiện tại"
                    variant="danger"
                    disabled={actions.busy}
                    onPress={() => handleDeleteToken(editing)}
                  />
                ) : null}
              </>
            ) : null}
          </View>
        ) : null}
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
  editSheetContent: {
    paddingTop: 16,
    paddingBottom: 24,
    gap: 16,
  },
  editIdentityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  editIdentityCopy: {
    flex: 1,
    gap: 2,
  },
  fieldSection: {
    gap: 10,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  quickActionsRow: {
    flexDirection: "row",
    gap: 10,
  },
  quickActionBtn: {
    flex: 1,
  },
});
