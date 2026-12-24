import { useRouter, type Href } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";
import {
  AlertCircle,
  ArrowRightUp,
  Check,
  Eye,
  Heart,
  Message,
  Plus,
  Refresh,
  Share,
  Trash,
  Users2,
  VideoPlay,
} from "reicon-react-native";

import { Permission } from "@/features/authorization/domain/permissions";
import { useCan } from "@/features/authorization/hooks/useAccess";
import { useIsReadOnly } from "@/infrastructure/query/connectivity";
import { DefaultHeaderActions } from "@/routes/navigation/components/DefaultHeaderActions";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AppIcon } from "@/shared/ui/AppIcon";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { NavigationMenu, NavigationMenuItem } from "@/shared/ui/NavigationMenu";
import { SegmentedControl } from "@/shared/ui/SegmentedControl";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import {
  AdminButton,
  AdminEmptyState,
  AdminField,
  AdminInfoBanner,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { MarketingDetailSkeleton } from "../components/MarketingSkeletons";
import { Colors, activeEffect, hexToRgba, radii } from "@/theme";
import {
  AddChannelTeamsSheet,
  type ChannelTeamCandidate,
} from "../components/AddChannelTeamsSheet";
import { ChannelViewsTrendChart } from "../components/MarketingCharts";
import {
  FilterPillButton,
  KpiMetricCard,
  formatCompactVi,
  formatNumberVi,
} from "../components/MarketingPrimitives";
import { ReconnectChannelTokenSheet } from "../components/ReconnectChannelTokenSheet";
import {
  SOCIAL_PLATFORM_META,
  SocialPlatformBadge,
} from "../components/SocialPlatformBadge";
import {
  SOCIAL_TOKEN_ENTRY_ENABLED,
  SOCIAL_TOKEN_ENTRY_UNAVAILABLE_MESSAGE,
} from "../constants/socialTokenEntry";
import { TIME_PERIOD_OPTIONS } from "../constants/marketing.constants";
import type { MarketingTimePeriod } from "../domain/marketing.types";
import { sumKnown } from "../domain/marketingMetrics";
import {
  useMarketingTeamOptions,
  useSocialAccountActions,
  useSocialAccountDetail,
  useSocialAccountViewsTrend,
} from "../queries/socialAccountQueries";
import { useMarketingStore } from "../store/marketing.store";

type DetailTab = "performance" | "teams" | "config";

const DETAIL_TABS: readonly { value: DetailTab; label: string }[] = [
  { value: "performance", label: "Hiệu suất" },
  { value: "teams", label: "Nhóm quản lý" },
  { value: "config", label: "Cấu hình" },
];

const SELECTABLE_PERIODS = TIME_PERIOD_OPTIONS.filter(
  (option) => option.value !== "custom",
);

function formatSyncTimestamp(iso?: string | null): string {
  if (!iso) return "Chưa đồng bộ";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "Chưa đồng bộ";
  const dd = String(parsed.getDate()).padStart(2, "0");
  const mm = String(parsed.getMonth() + 1).padStart(2, "0");
  const hh = String(parsed.getHours()).padStart(2, "0");
  const min = String(parsed.getMinutes()).padStart(2, "0");
  return `${dd}/${mm}, ${hh}:${min}`;
}

export function SocialAccountDetailScreen({
  socialAccountId,
}: {
  socialAccountId: string;
}) {
  const router = useRouter();
  const toast = useToast();

  const readable = useCan(Permission.MARKETING_SOCIAL_ACCOUNT_READ);
  const canManageConnection = useCan(Permission.MARKETING_SOCIAL_ACCOUNT_UPDATE);
  const canEnterToken = canManageConnection && SOCIAL_TOKEN_ENTRY_ENABLED;
  const canReadContents = useCan(Permission.MARKETING_CONTENT_READ);
  const canReadTeams = useCan(Permission.MARKETING_TEAM_READ);
  const isReadOnly = useIsReadOnly();

  const accountQuery = useSocialAccountDetail(socialAccountId, readable);
  const trendQuery = useSocialAccountViewsTrend(socialAccountId, readable);
  const teamsQuery = useMarketingTeamOptions(readable && canReadTeams);
  const actions = useSocialAccountActions();

  const contents = useMarketingStore((s) => s.contents);
  const groups = useMarketingStore((s) => s.groups);
  const fetchContents = useMarketingStore((s) => s.fetchContents);
  const fetchGroups = useMarketingStore((s) => s.fetchGroups);

  useEffect(() => {
    if (canReadContents && contents.length === 0) void fetchContents();
    if (canReadTeams && groups.length === 0) void fetchGroups();
  }, [canReadContents, canReadTeams, contents.length, fetchContents, fetchGroups, groups.length]);

  const account = accountQuery.data;

  const [activeTab, setActiveTab] = useState<DetailTab>("performance");
  const [period, setPeriod] = useState<MarketingTimePeriod>("this_week");
  const [periodSheetOpen, setPeriodSheetOpen] = useState(false);
  const [addTeamSheetOpen, setAddTeamSheetOpen] = useState(false);
  const [reconnectSheetOpen, setReconnectSheetOpen] = useState(false);
  const [confirmingDisconnect, setConfirmingDisconnect] = useState(false);
  const [verifyStatus, setVerifyStatus] = useState<
    "idle" | "verified" | "disconnected"
  >("idle");
  const [editName, setEditName] = useState("");

  const [prevDisplayName, setPrevDisplayName] = useState(account?.displayName);
  if (account?.displayName !== prevDisplayName) {
    setPrevDisplayName(account?.displayName);
    if (account?.displayName) {
      setEditName(account.displayName);
    }
  }

  const isDisconnected = Boolean(
    account &&
    account.active &&
    (!account.hasToken || verifyStatus === "disconnected"),
  );

  const channelContents = useMemo(() => {
    if (!account) return [];
    const targetPlatform = account.platform.toLowerCase();
    return contents.filter((item) => item.platform === targetPlatform);
  }, [account, contents]);

  const kpiSummary = useMemo(() => {
    const views = sumKnown(channelContents.map((c) => c.views));
    const likes = sumKnown(channelContents.map((c) => c.likes));
    const comments = sumKnown(channelContents.map((c) => c.comments));
    const shares = sumKnown(channelContents.map((c) => c.shares));
    const highPerforming = channelContents.filter(
      (c) => c.isHighPerforming,
    ).length;

    return {
      posts: channelContents.length,
      views,
      likes,
      comments,
      shares,
      highPerforming,
    };
  }, [channelContents]);

  const trendData = useMemo(() => {
    if (!trendQuery.data || trendQuery.data.length === 0) return [];
    return trendQuery.data.map(({ date, views }) => {
      const [, m, d] = date.split("-");
      return {
        label: d && m ? `${d}/${m}` : date,
        views,
      };
    });
  }, [trendQuery.data]);

  const allTeamCandidates = useMemo<ChannelTeamCandidate[]>(() => {
    const memberCountById = new Map<string, number>();
    for (const g of groups) {
      memberCountById.set(g.id, g.memberCount);
    }
    return teamsQuery.items.map((t) => ({
      id: t.marketingTeamId,
      name: t.name,
      memberCount: memberCountById.get(t.marketingTeamId),
    }));
  }, [groups, teamsQuery.items]);

  const assignedTeams = useMemo(() => {
    if (!account) return [];
    const byId = new Map(allTeamCandidates.map((t) => [t.id, t]));
    return account.marketingTeamIds.map(
      (id) =>
        byId.get(id) ?? { id, name: "Nhóm Marketing", memberCount: undefined },
    );
  }, [account, allTeamCandidates]);

  const currentPeriodLabel =
    TIME_PERIOD_OPTIONS.find((o) => o.value === period)?.label ?? "Tuần này";

  const handleRefresh = async () => {
    await Promise.all([
      accountQuery.refetch(),
      canReadContents ? fetchContents() : Promise.resolve(),
      canReadTeams ? fetchGroups() : Promise.resolve(),
    ]);
  };

  const handleVerifyConnection = async () => {
    if (!account || actions.busy) return;
    try {
      const result = await actions.verify(account.marketingSocialAccountId);
      const isOk = result.status === "VERIFIED";
      setVerifyStatus(isOk ? "verified" : "disconnected");
      toast.show({
        message: isOk
          ? "Kết nối kênh hợp lệ"
          : `Mất kết nối: ${[result.status, result.detail].filter(Boolean).join(" · ")}`,
        variant: isOk ? "success" : "error",
      });
    } catch {
      toast.show({ message: "Không thể kiểm tra kết nối", variant: "error" });
    }
  };

  const handleAddTeams = async (newTeamIds: string[]) => {
    if (!account || actions.busy) return;
    const merged = Array.from(
      new Set([...account.marketingTeamIds, ...newTeamIds]),
    );
    try {
      await actions.save(account.marketingSocialAccountId, {
        platform: account.platform,
        externalAccountId: account.externalAccountId,
        displayName: account.displayName,
        marketingTeamIds: merged,
      });
      toast.show({ message: "Đã thêm nhóm quản lý", variant: "success" });
      setAddTeamSheetOpen(false);
    } catch (err) {
      toast.show({
        message:
          err instanceof Error ? err.message : "Không thể thêm nhóm quản lý",
        variant: "error",
      });
    }
  };

  const handleRemoveTeam = (team: ChannelTeamCandidate) => {
    if (!account || actions.busy) return;
    Alert.alert(
      "Gỡ nhóm quản lý?",
      `Nhóm "${team.name}" sẽ không còn quyền sử dụng kênh này.`,
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Gỡ nhóm",
          style: "destructive",
          onPress: () => {
            const nextTeamIds = account.marketingTeamIds.filter(
              (id) => id !== team.id,
            );
            void actions
              .save(account.marketingSocialAccountId, {
                platform: account.platform,
                externalAccountId: account.externalAccountId,
                displayName: account.displayName,
                marketingTeamIds: nextTeamIds,
              })
              .then(() => {
                toast.show({
                  message: "Đã gỡ nhóm quản lý",
                  variant: "success",
                });
              })
              .catch(() => {
                toast.show({
                  message: "Không thể gỡ nhóm quản lý",
                  variant: "error",
                });
              });
          },
        },
      ],
    );
  };

  const handleSaveName = async () => {
    if (!account || !editName.trim() || actions.busy) return;
    try {
      await actions.save(account.marketingSocialAccountId, {
        platform: account.platform,
        externalAccountId: account.externalAccountId,
        displayName: editName.trim(),
        marketingTeamIds: account.marketingTeamIds,
      });
      toast.show({ message: "Đã cập nhật tên kênh", variant: "success" });
    } catch (err) {
      toast.show({
        message:
          err instanceof Error ? err.message : "Không thể cập nhật tên kênh",
        variant: "error",
      });
    }
  };

  const handleToggleActive = async () => {
    if (!account || actions.busy) return;
    try {
      const updated = await actions.status(
        account.marketingSocialAccountId,
        !account.active,
      );
      toast.show({
        message: updated.active ? "Đã bật kênh" : "Đã tạm tắt kênh",
        variant: "success",
      });
    } catch {
      toast.show({
        message: "Không thể đổi trạng thái kênh",
        variant: "error",
      });
    }
  };

  const handleDisconnect = async () => {
    if (!account || actions.busy) return;
    try {
      await actions.token(account.marketingSocialAccountId, null);
      setVerifyStatus("idle");
      toast.show({ message: "Đã ngắt kết nối kênh", variant: "success" });
    } catch {
      toast.show({ message: "Không thể ngắt kết nối kênh", variant: "error" });
    } finally {
      setConfirmingDisconnect(false);
    }
  };

  if (!readable) {
    return (
      <StackScreenLayout title="Chi tiết kênh">
        <View style={styles.stateBox}>
          <AdminEmptyState message="Bạn chưa có quyền xem chi tiết kênh quản lý." />
        </View>
      </StackScreenLayout>
    );
  }

  if (accountQuery.isLoading && !account) {
    return (
      <StackScreenLayout title="Chi tiết kênh">
        <View style={styles.stateBox}>
          <MarketingDetailSkeleton />
        </View>
      </StackScreenLayout>
    );
  }

  if (accountQuery.isError || !account) {
    return (
      <StackScreenLayout title="Chi tiết kênh">
        <View style={styles.stateBox}>
          <AdminInfoBanner tone="warning">
            Không thể tải thông tin kênh quản lý.
          </AdminInfoBanner>
          <AdminButton
            label="Thử lại"
            variant="secondary"
            onPress={() => void accountQuery.refetch()}
          />
        </View>
      </StackScreenLayout>
    );
  }

  const platformLabel = SOCIAL_PLATFORM_META[account.platform].label;
  const statusColor = !account.active
    ? Colors.light.textSecondary
    : isDisconnected
      ? Colors.light.error
      : Colors.light.success;
  const statusLabel = !account.active
    ? "Đã tắt"
    : isDisconnected
      ? "Mất kết nối"
      : "Đã kết nối";

  return (
    <StackScreenLayout
      title="Chi tiết kênh"
      refreshing={accountQuery.isRefetching}
      onRefresh={handleRefresh}
      rightActions={<DefaultHeaderActions />}
      contentContainerStyle={styles.scrollContent}
    >
      {/* Header thông tin kênh */}
      <View style={styles.headerCard}>
        <View style={styles.identityRow}>
          <SocialPlatformBadge
            platform={account.platform}
            shape="rounded"
            size={48}
          />
          <View style={styles.identityCopy}>
            <ThemedText type="title" numberOfLines={1}>
              {account.displayName}
            </ThemedText>
            <ThemedText
              type="caption"
              style={styles.mutedText}
              numberOfLines={1}
            >
              {platformLabel} · {account.externalAccountId}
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
        </View>

        <View style={styles.syncRow}>
          <ThemedText type="caption" style={styles.mutedText}>
            Đồng bộ lần cuối: {formatSyncTimestamp(account.updatedAt)}
          </ThemedText>
          {canManageConnection ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Kiểm tra kết nối"
              accessibilityState={{ disabled: actions.busy || isReadOnly }}
              hitSlop={8}
              disabled={actions.busy || isReadOnly}
              onPress={() => void handleVerifyConnection()}
              style={({ pressed }) => [
                styles.syncBtn,
                activeEffect(pressed, "pressed"),
              ]}
            >
              <AppIcon
                icon={<Refresh />}
                size={16}
                color={Colors.light.textSecondary}
              />
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Banner cảnh báo mất kết nối (giữ nguyên dữ liệu, không xóa kênh) */}
      {isDisconnected ? (
        <View style={styles.disconnectedBanner}>
          <View style={styles.disconnectedHeader}>
            <AppIcon icon={<AlertCircle />} size={18} color="#9A3412" />
            <ThemedText type="featureLabel" style={styles.disconnectedTitle}>
              Kết nối cần được cập nhật
            </ThemedText>
          </View>
          <ThemedText type="bodySmall" style={styles.disconnectedBody}>
            Hệ thống không thể tiếp tục đồng bộ số liệu. Các dữ liệu đã thu thập
            trước đó vẫn được giữ nguyên.
          </ThemedText>
          {canEnterToken ? (
            <AdminButton
              requiresNetwork
              label="Kết nối lại"
              variant="primary"
              disabled={actions.busy}
              onPress={() => setReconnectSheetOpen(true)}
            />
          ) : null}
        </View>
      ) : null}

      {/* 3 tab điều hướng */}
      <SegmentedControl
        options={DETAIL_TABS}
        value={activeTab}
        onChange={setActiveTab}
      />

      {activeTab === "performance" ? (
        <View style={styles.tabSection}>
          <View style={styles.periodHeaderRow}>
            <ThemedText type="featureLabel" style={styles.sectionTitle}>
              Tổng quan hiệu suất
            </ThemedText>
            <FilterPillButton
              label={currentPeriodLabel}
              onPress={() => setPeriodSheetOpen(true)}
            />
          </View>

          <View style={styles.kpiGrid}>
            <KpiMetricCard
              label="Bài đăng"
              value={formatNumberVi(kpiSummary.posts)}
              icon={<VideoPlay />}
              style={styles.kpiCardItem}
            />
            <KpiMetricCard
              label="Lượt xem"
              value={formatCompactVi(kpiSummary.views)}
              icon={<Eye />}
              style={styles.kpiCardItem}
            />
            <KpiMetricCard
              label="Lượt thích"
              value={formatCompactVi(kpiSummary.likes)}
              icon={<Heart />}
              style={styles.kpiCardItem}
            />
            <KpiMetricCard
              label="Bình luận"
              value={formatCompactVi(kpiSummary.comments)}
              icon={<Message />}
              style={styles.kpiCardItem}
            />
            <KpiMetricCard
              label="Chia sẻ"
              value={formatCompactVi(kpiSummary.shares)}
              icon={<Share />}
              style={styles.kpiCardItem}
            />
            <KpiMetricCard
              label="Nội dung nổi bật"
              value={formatNumberVi(kpiSummary.highPerforming)}
              icon={<ArrowRightUp />}
              style={styles.kpiCardItem}
            />
          </View>

          <View style={styles.chartSection}>
            <ThemedText type="featureLabel" style={styles.sectionTitle}>
              Xu hướng lượt xem
            </ThemedText>
            <ChannelViewsTrendChart data={trendData} />
          </View>

          <NavigationMenu>
            <NavigationMenuItem
              icon={<VideoPlay />}
              title="Nội dung đã đăng"
              count={channelContents.length}
              onPress={() =>
                router.push("/marketing/content/published" as Href)
              }
            />
          </NavigationMenu>
        </View>
      ) : activeTab === "teams" ? (
        <View style={styles.tabSection}>
          <View style={styles.teamsHeaderRow}>
            <ThemedText type="featureLabel" style={styles.sectionTitle}>
              Nhóm quản lý ({assignedTeams.length})
            </ThemedText>
            {canManageConnection ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Thêm nhóm"
                accessibilityState={{ disabled: actions.busy || isReadOnly }}
                disabled={actions.busy || isReadOnly}
                onPress={() => setAddTeamSheetOpen(true)}
                style={({ pressed }) => [
                  styles.addTeamBtn,
                  (actions.busy || isReadOnly) && { opacity: 0.4 },
                  activeEffect(pressed, "pressedScale"),
                ]}
              >
                <AppIcon
                  icon={<Plus />}
                  size={15}
                  color={Colors.light.surface}
                />
                <ThemedText type="featureLabel" style={styles.addTeamBtnText}>
                  Thêm nhóm
                </ThemedText>
              </Pressable>
            ) : null}
          </View>

          {assignedTeams.length === 0 ? (
            <AdminEmptyState message="Kênh chưa được gắn cho nhóm quản lý nào." />
          ) : (
            <View style={styles.card}>
              {assignedTeams.map((team, idx) => (
                <View
                  key={team.id}
                  style={[styles.teamRow, idx > 0 && styles.rowBorder]}
                >
                  <View style={styles.teamIconBox}>
                    <AppIcon
                      icon={<Users2 />}
                      size={20}
                      color={Colors.light.text}
                    />
                  </View>
                  <View style={styles.teamCopy}>
                    <ThemedText type="featureLabel" numberOfLines={1}>
                      {team.name}
                    </ThemedText>
                    <ThemedText type="caption" style={styles.mutedText}>
                      {team.memberCount != null
                        ? `${team.memberCount} thành viên`
                        : "Nhóm Marketing"}
                    </ThemedText>
                  </View>
                  {canManageConnection ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Gỡ ${team.name}`}
                      accessibilityState={{ disabled: actions.busy || isReadOnly }}
                      hitSlop={8}
                      disabled={actions.busy || isReadOnly}
                      onPress={() => handleRemoveTeam(team)}
                      style={({ pressed }) => [
                        styles.removeTeamBtn,
                        (actions.busy || isReadOnly) && { opacity: 0.4 },
                        activeEffect(pressed, "pressed"),
                      ]}
                    >
                      <AppIcon
                        icon={<Trash />}
                        size={18}
                        color={Colors.light.textSecondary}
                      />
                    </Pressable>
                  ) : null}
                </View>
              ))}
            </View>
          )}
        </View>
      ) : (
        <View style={styles.tabSection}>
          {/* Thông tin kênh */}
          <View style={styles.card}>
            <ThemedText type="featureLabel" style={styles.sectionTitle}>
              Thông tin kênh
            </ThemedText>

            <AdminField
              label="Tên hiển thị"
              value={editName}
              onChangeText={setEditName}
              editable={canManageConnection && !actions.busy}
              placeholder="Nhập tên kênh"
            />

            <View style={styles.metaRow}>
              <ThemedText type="bodySmall" style={styles.mutedText}>
                Nền tảng
              </ThemedText>
              <ThemedText type="featureLabel">{platformLabel}</ThemedText>
            </View>
            <View style={styles.metaRow}>
              <ThemedText type="bodySmall" style={styles.mutedText}>
                ID kênh
              </ThemedText>
              <ThemedText type="bodySmall">
                {account.externalAccountId}
              </ThemedText>
            </View>

            {canManageConnection &&
            editName.trim() &&
            editName.trim() !== account.displayName ? (
              <AdminButton requiresNetwork
                label="Lưu tên kênh"
                variant="primary"
                disabled={actions.busy}
                loading={actions.busy}
                onPress={() => void handleSaveName()}
              />
            ) : null}
          </View>

          {/* Kết nối & Token */}
          <View style={styles.card}>
            <ThemedText type="featureLabel" style={styles.sectionTitle}>
              Kết nối & Token
            </ThemedText>

            <View style={styles.metaRow}>
              <ThemedText type="bodySmall" style={styles.mutedText}>
                Trạng thái
              </ThemedText>
              <ThemedText type="featureLabel" style={{ color: statusColor }}>
                {statusLabel}
              </ThemedText>
            </View>

            <View style={styles.metaRow}>
              <ThemedText type="bodySmall" style={styles.mutedText}>
                Access Token
              </ThemedText>
              <ThemedText type="bodySmall" style={styles.tokenMaskedText}>
                {account.hasToken
                  ? "•••••••••••••••• (Đã mã hóa)"
                  : "Chưa kết nối"}
              </ThemedText>
            </View>

            {canManageConnection ? (
              <View style={styles.configActions}>
                {canEnterToken ? (
                  <AdminButton
                    requiresNetwork
                    label={isDisconnected ? "Kết nối lại" : "Cập nhật token"}
                    variant="primary"
                    disabled={actions.busy}
                    onPress={() => setReconnectSheetOpen(true)}
                  />
                ) : (
                  <AdminInfoBanner tone="info">
                    {SOCIAL_TOKEN_ENTRY_UNAVAILABLE_MESSAGE}
                  </AdminInfoBanner>
                )}
                <View style={styles.quickActionsRow}>
                  <AdminButton requiresNetwork
                    label="Kiểm tra kết nối"
                    variant="secondary"
                    disabled={actions.busy}
                    onPress={() => void handleVerifyConnection()}
                    style={styles.quickActionBtn}
                  />
                  <AdminButton requiresNetwork
                    label={account.active ? "Tạm tắt kênh" : "Bật lại kênh"}
                    variant="secondary"
                    disabled={actions.busy}
                    onPress={() => void handleToggleActive()}
                    style={styles.quickActionBtn}
                  />
                </View>
                {account.hasToken ? (
                  <AdminButton
                    requiresNetwork
                    label="Ngắt kết nối"
                    variant="danger"
                    disabled={actions.busy}
                    onPress={() => setConfirmingDisconnect(true)}
                  />
                ) : null}
              </View>
            ) : (
              <AdminInfoBanner tone="info">
                Chỉ quản trị viên có quyền quản lý kết nối mới được cập nhật
                token.
              </AdminInfoBanner>
            )}
          </View>
        </View>
      )}

      {/* BottomSheet chọn khoảng thời gian */}
      <BottomSheetWindow
        visible={periodSheetOpen}
        title="Chọn khoảng thời gian"
        accessibilityLabel="Chọn khoảng thời gian"
        backdropAccessibilityLabel="Đóng chọn khoảng thời gian"
        onClose={() => setPeriodSheetOpen(false)}
      >
        <View style={styles.periodList}>
          {SELECTABLE_PERIODS.map((option, idx) => {
            const selected = option.value === period;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => {
                  setPeriod(option.value);
                  setPeriodSheetOpen(false);
                }}
                style={({ pressed }) => [
                  styles.periodOptionRow,
                  idx > 0 && styles.rowBorder,
                  activeEffect(pressed, "pressedHighlight"),
                ]}
              >
                <ThemedText
                  type="body"
                  style={selected ? styles.periodSelectedText : undefined}
                >
                  {option.label}
                </ThemedText>
                {selected ? (
                  <AppIcon
                    icon={<Check />}
                    size={18}
                    color={Colors.light.primary}
                  />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </BottomSheetWindow>

      {/* BottomSheet thêm nhóm quản lý */}
      <AddChannelTeamsSheet
        visible={addTeamSheetOpen}
        channelName={account.displayName}
        allTeams={allTeamCandidates}
        assignedTeamIds={account.marketingTeamIds}
        busy={actions.busy}
        onSubmit={handleAddTeams}
        onClose={() => setAddTeamSheetOpen(false)}
      />

      <ConfirmationDialog
        requiresNetwork
        visible={confirmingDisconnect}
        title="Ngắt kết nối kênh?"
        description={
          SOCIAL_TOKEN_ENTRY_ENABLED
            ? "Token đã lưu sẽ bị xóa và kênh ngừng đồng bộ. Số liệu đã thu thập vẫn được giữ. Muốn kết nối lại, bạn cần nhập token mới."
            : "Token đã lưu sẽ bị xóa và kênh ngừng đồng bộ. Số liệu đã thu thập vẫn được giữ. Bạn không thể kết nối lại trên thiết bị này."
        }
        confirmLabel="Ngắt kết nối"
        confirmVariant="danger"
        pending={actions.busy}
        onCancel={() => setConfirmingDisconnect(false)}
        onConfirm={() => void handleDisconnect()}
      />

      {/* BottomSheet cập nhật token */}
      {canEnterToken ? (
        <ReconnectChannelTokenSheet
          visible={reconnectSheetOpen}
          account={account}
          busy={actions.busy}
          onSaveToken={(id, tokenValue) => actions.token(id, tokenValue)}
          onSuccess={() => {
            setVerifyStatus("verified");
            toast.show({
              message: "Đã cập nhật kết nối kênh",
              variant: "success",
            });
          }}
          onClose={() => setReconnectSheetOpen(false)}
        />
      ) : null}
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 14,
  },
  stateBox: {
    padding: 16,
    gap: 12,
  },
  headerCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.7),
    padding: 14,
    gap: 12,
  },
  identityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  identityCopy: {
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
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  statusText: {
    fontWeight: "600",
  },
  mutedText: {
    color: Colors.light.textSecondary,
  },
  syncRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: hexToRgba(Colors.light.divider, 0.8),
  },
  syncBtn: {
    padding: 6,
    borderRadius: radii.pill,
  },
  disconnectedBanner: {
    backgroundColor: hexToRgba(Colors.light.warning, 0.12),
    borderRadius: radii.lg,
    borderCurve: "continuous",
    padding: 16,
    gap: 10,
  },
  disconnectedHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  disconnectedTitle: {
    color: "#9A3412",
  },
  disconnectedBody: {
    color: "#9A3412",
  },
  tabSection: {
    gap: 14,
  },
  periodHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  sectionTitle: {
    color: Colors.light.text,
  },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  kpiCardItem: {
    width: "48%",
    flexGrow: 1,
  },
  chartSection: {
    gap: 8,
  },
  teamsHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  addTeamBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
  },
  addTeamBtnText: {
    color: Colors.light.surface,
  },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.7),
    padding: 14,
    gap: 12,
  },
  teamRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 8,
  },
  rowBorder: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: hexToRgba(Colors.light.divider, 0.8),
  },
  teamIconBox: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    borderCurve: "continuous",
    backgroundColor: Colors.light.backgroundElement,
    alignItems: "center",
    justifyContent: "center",
  },
  teamCopy: {
    flex: 1,
    gap: 2,
  },
  removeTeamBtn: {
    padding: 8,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  tokenMaskedText: {
    color: Colors.light.text,
    fontWeight: "500",
  },
  configActions: {
    gap: 10,
    marginTop: 4,
  },
  quickActionsRow: {
    flexDirection: "row",
    gap: 10,
  },
  quickActionBtn: {
    flex: 1,
  },
  periodList: {
    paddingBottom: 16,
  },
  periodOptionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 4,
  },
  periodSelectedText: {
    color: Colors.light.primary,
    fontWeight: "600",
  },
});
