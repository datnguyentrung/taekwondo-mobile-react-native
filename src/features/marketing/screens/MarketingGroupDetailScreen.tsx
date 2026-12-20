import { useCallback, useMemo, useState } from "react";
import { useIsReadOnly } from "@/infrastructure/query/connectivity";
import { Alert, Pressable, StyleSheet, View } from "react-native";
import {
  Check,
  Crown,
  Ranking,
  Trash,
  Trophy,
  Users2,
  VideoPlay,
} from "reicon-react-native";
import { useFocusEffect, useRouter, type Href } from "expo-router";

import { Permission } from "@/features/authorization/domain/permissions";
import { useCan } from "@/features/authorization/hooks/useAccess";
import { DefaultHeaderActions } from "@/routes/navigation/components/DefaultHeaderActions";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AppIcon } from "@/shared/ui/AppIcon";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { NavigationMenu, NavigationMenuItem } from "@/shared/ui/NavigationMenu";
import { SegmentedControl } from "@/shared/ui/SegmentedControl";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import { UserAvatar } from "@/shared/ui/UserAvatar";
import {
  AdminButton,
  AdminChip,
  AdminEmptyState,
  AdminField,
  AdminInfoBanner,
  AdminSearchField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { MarketingDetailSkeleton } from "../components/MarketingSkeletons";
import { Colors, activeEffect, hexToRgba, radii } from "@/theme";
import {
  marketingApi,
  type MarketingTeamMemberResponse,
} from "../api/marketing.api";
import { mapTeamDtoToGroup } from "../api/marketing.mapper";
import type { SocialAccount } from "../api/socialAccounts.api";
import { AttachTeamChannelsSheet } from "../components/AttachTeamChannelsSheet";
import { MarketingProgressBar } from "../components/MarketingPrimitives";
import {
  SOCIAL_PLATFORM_META,
  SocialPlatformBadge,
} from "../components/SocialPlatformBadge";
import {
  TeamDetailActionFab,
  type TeamDetailActionId,
} from "../components/TeamDetailActionFab";
import type { MarketingGroup } from "../domain/marketing.types";
import {
  useSocialAccountActions,
  useSocialAccounts,
} from "../queries/socialAccountQueries";
import { useMarketingStore } from "../store/marketing.store";

type GroupDetailTab = "overview" | "members" | "channels";

const GROUP_DETAIL_TABS: readonly { value: GroupDetailTab; label: string }[] = [
  { value: "overview", label: "Tổng quan" },
  { value: "members", label: "Thành viên" },
  { value: "channels", label: "Kênh" },
];

function ThreeDotsIcon() {
  return (
    <View style={styles.dotsWrap}>
      <View style={styles.dot} />
      <View style={styles.dot} />
      <View style={styles.dot} />
    </View>
  );
}

export function MarketingGroupDetailScreen({ groupId }: { groupId: string }) {
  const offline = useIsReadOnly();
  const router = useRouter();
  const toast = useToast();

  const canReadTeam = useCan(Permission.MARKETING_TEAM_READ);
  const canReadChannels = useCan(Permission.MARKETING_SOCIAL_ACCOUNT_READ);
  const canUpdateTeam = useCan(Permission.MARKETING_TEAM_UPDATE);
  const canManageMembers = useCan(Permission.MARKETING_TEAM_MEMBER_CREATE);
  const canUpdateMembers = useCan(Permission.MARKETING_TEAM_MEMBER_UPDATE);
  const canManageChannels = useCan(Permission.MARKETING_SOCIAL_ACCOUNT_UPDATE);

  const cachedGroup = useMarketingStore((s) =>
    s.groups.find((g) => g.id === groupId),
  );
  const fetchGroups = useMarketingStore((s) => s.fetchGroups);

  const channelsQuery = useSocialAccounts(undefined, canReadChannels);
  const channelActions = useSocialAccountActions();

  const [team, setTeam] = useState<MarketingGroup | null>(cachedGroup ?? null);
  const [members, setMembers] = useState<MarketingTeamMemberResponse[]>([]);
  const [monthlyKpiTarget, setMonthlyKpiTarget] = useState<number | null>(null);
  const [weeklyContentKpiTarget, setWeeklyContentKpiTarget] = useState<number | null>(null);
  const [loading, setLoading] = useState(!cachedGroup);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<GroupDetailTab>("overview");
  const [memberSearch, setMemberSearch] = useState("");
  const [leaderSheetOpen, setLeaderSheetOpen] = useState(false);
  const [selectedMemberForMenu, setSelectedMemberForMenu] =
    useState<MarketingTeamMemberResponse | null>(null);
  const [attachChannelsOpen, setAttachChannelsOpen] = useState(false);
  const [selectedChannelForMenu, setSelectedChannelForMenu] =
    useState<SocialAccount | null>(null);
  const [editTeamSheetOpen, setEditTeamSheetOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [actionBusy, setActionBusy] = useState(false);

  const loadAll = useCallback(
    async (isRefresh = false) => {
      if (!groupId || !canReadTeam) return;
      if (isRefresh) setRefreshing(true);
      else setLoading((prev) => prev);
      setLoadError(null);

      try {
        const [teamDto, membersRaw, progressRaw] = await Promise.all([
          marketingApi.getTeamById(groupId),
          marketingApi.getTeamMembers(groupId, { page: 0, size: 100 }),
          marketingApi.getTeamTargetProgress(groupId).catch(() => null),
        ]);

        const mappedTeam = mapTeamDtoToGroup(teamDto);
        setTeam(mappedTeam);

        const memberRows = Array.isArray(membersRaw)
          ? membersRaw
          : Array.isArray(membersRaw?.content)
            ? membersRaw.content
            : [];
        setMembers(memberRows.filter((m) => !m.leftAt));
        useMarketingStore.getState().cacheTeamMembers(groupId, memberRows);

        const progressRows = Array.isArray(progressRaw)
          ? progressRaw
          : Array.isArray(progressRaw?.content)
            ? progressRaw.content
            : [];

        const paidTarget = progressRows.find(
          (p: Record<string, any>) => p.targetType === "PAID_ENROLLMENT",
        );
        const contentTarget = progressRows.find(
          (p: Record<string, any>) => p.targetType === "CONTENT_PUBLISHED",
        );
        setMonthlyKpiTarget(
          paidTarget?.targetValue != null ? Number(paidTarget.targetValue) : null,
        );
        setWeeklyContentKpiTarget(
          contentTarget?.targetValue != null ? Number(contentTarget.targetValue) : null,
        );
      } catch (err) {
        setLoadError(
          err instanceof Error ? err.message : "Không thể tải thông tin nhóm.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [groupId],
  );

  useFocusEffect(
    useCallback(() => {
      void loadAll(true);
    }, [loadAll]),
  );

  const openAddMemberScreen = useCallback(() => {
    router.push({
      pathname: "/marketing/staff/create",
      params: { defaultGroupId: groupId, lockGroup: "true" },
    } as Href);
  }, [groupId, router]);

  const leader = useMemo(
    () => members.find((m) => m.role === "LEADER") ?? null,
    [members],
  );

  const leaderDisplayName =
    leader?.fullName?.trim() ||
    (team?.leaderName && team.leaderName !== "Chưa phân công"
      ? team.leaderName
      : null);

  const assignedChannels = useMemo(
    () =>
      channelsQuery.items.filter((c) => c.marketingTeamIds.includes(groupId)),
    [channelsQuery.items, groupId],
  );

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return members;
    return members.filter((m) =>
      (m.fullName ?? m.userId).toLowerCase().includes(q),
    );
  }, [memberSearch, members]);

  const isActive = team?.status !== "INACTIVE";
  const hasMonthlyKpi = monthlyKpiTarget != null && monthlyKpiTarget > 0;
  const setupIncomplete =
    members.length === 0 ||
    !leader ||
    assignedChannels.length === 0 ||
    !hasMonthlyKpi;

  const handleAssignLeader = async (userId: string) => {
    if (!canUpdateMembers || actionBusy) return;
    setActionBusy(true);
    try {
      await marketingApi.setTeamLeader(groupId, { userId });
      toast.show({ message: "Đã cập nhật trưởng nhóm", variant: "success" });
      setLeaderSheetOpen(false);
      setSelectedMemberForMenu(null);
      const nextMembers = members.map(member => ({...member, role: member.userId === userId ? "LEADER" as const : "MEMBER" as const}));
      setMembers(nextMembers);
      useMarketingStore.getState().cacheTeamMembers(groupId, nextMembers);
    } catch (err) {
      toast.show({
        message:
          err instanceof Error ? err.message : "Không thể phân công trưởng nhóm",
        variant: "error",
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleRemoveMember = (member: MarketingTeamMemberResponse) => {
    const memberName = member.fullName?.trim() || member.userId;
    const isLeader = member.role === "LEADER";
    const message = isLeader
      ? `"${memberName}" đang là trưởng nhóm. Khi gỡ khỏi nhóm, vị trí trưởng nhóm sẽ bị để trống cho đến khi bạn phân công người thay thế.`
      : `Bạn có chắc muốn gỡ "${memberName}" khỏi nhóm này?`;

    Alert.alert("Gỡ thành viên khỏi nhóm?", message, [
      { text: "Hủy", style: "cancel" },
      {
        text: "Gỡ khỏi nhóm",
        style: "destructive",
        onPress: () => {
          setSelectedMemberForMenu(null);
          setActionBusy(true);
          void marketingApi
            .removeTeamMember(groupId, member.marketingTeamMemberId)
            .then(async () => {
              toast.show({
                message: "Đã gỡ thành viên khỏi nhóm",
                variant: "success",
              });
              const nextMembers = members.filter(row => row.marketingTeamMemberId !== member.marketingTeamMemberId);
              setMembers(nextMembers);
              useMarketingStore.getState().cacheTeamMembers(groupId, nextMembers);
            })
            .catch(() => {
              toast.show({
                message: "Không thể gỡ thành viên khỏi nhóm",
                variant: "error",
              });
            })
            .finally(() => setActionBusy(false));
        },
      },
    ]);
  };

  const handleConfirmChannels = async (selectedChannelIds: string[]) => {
    const selectedSet = new Set(selectedChannelIds);
    const toUpdate = channelsQuery.items.filter((channel) => {
      const currentlyAssigned = channel.marketingTeamIds.includes(groupId);
      const shouldAssign = selectedSet.has(channel.marketingSocialAccountId);
      return currentlyAssigned !== shouldAssign;
    });

    if (toUpdate.length === 0) {
      setAttachChannelsOpen(false);
      return;
    }

    try {
      for (const channel of toUpdate) {
        const shouldAssign = selectedSet.has(channel.marketingSocialAccountId);
        const nextTeamIds = shouldAssign
          ? Array.from(new Set([...channel.marketingTeamIds, groupId]))
          : channel.marketingTeamIds.filter((id) => id !== groupId);

        await channelActions.save(channel.marketingSocialAccountId, {
          platform: channel.platform,
          externalAccountId: channel.externalAccountId,
          displayName: channel.displayName,
          marketingTeamIds: nextTeamIds,
        });
      }
      toast.show({
        message: "Đã cập nhật danh sách kênh của nhóm",
        variant: "success",
      });
      setAttachChannelsOpen(false);
    } catch (err) {
      toast.show({
        message:
          err instanceof Error ? err.message : "Không thể cập nhật kênh cho nhóm",
        variant: "error",
      });
    }
  };

  const handleDetachChannel = (channel: SocialAccount) => {
    Alert.alert(
      "Gỡ kênh khỏi nhóm?",
      `Kênh "${channel.displayName}" sẽ không còn gắn với nhóm này. Token và dữ liệu thống kê cũ vẫn được giữ nguyên.`,
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Gỡ kênh",
          style: "destructive",
          onPress: () => {
            setSelectedChannelForMenu(null);
            const nextTeamIds = channel.marketingTeamIds.filter(
              (id) => id !== groupId,
            );
            void channelActions
              .save(channel.marketingSocialAccountId, {
                platform: channel.platform,
                externalAccountId: channel.externalAccountId,
                displayName: channel.displayName,
                marketingTeamIds: nextTeamIds,
              })
              .then(() => {
                toast.show({
                  message: "Đã gỡ kênh khỏi nhóm",
                  variant: "success",
                });
              })
              .catch(() => {
                toast.show({
                  message: "Không thể gỡ kênh khỏi nhóm",
                  variant: "error",
                });
              });
          },
        },
      ],
    );
  };

  const handleSaveTeamInfo = async () => {
    if (!editName.trim() || actionBusy) return;
    setActionBusy(true);
    try {
      await marketingApi.updateTeam(groupId, {
        name: editName.trim(),
        description: editDescription.trim() || undefined,
      });
      toast.show({
        message: "Đã cập nhật thông tin nhóm",
        variant: "success",
      });
      setEditTeamSheetOpen(false);
      await loadAll(true);
      void fetchGroups();
    } catch (err) {
      toast.show({
        message:
          err instanceof Error
            ? err.message
            : "Không thể cập nhật thông tin nhóm",
        variant: "error",
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleToggleTeamStatus = (confirmArchive = false) => {
    const nextStatus = isActive ? "INACTIVE" : "ACTIVE";
    const title = confirmArchive
      ? "Xóa / lưu trữ nhóm?"
      : isActive
        ? "Tạm ngừng hoạt động nhóm?"
        : "Kích hoạt lại nhóm?";
    const body = confirmArchive
      ? "Nhóm sẽ được chuyển sang trạng thái tạm ngưng và lưu trữ an toàn để không làm mất dữ liệu lịch sử."
      : isActive
        ? "Nhóm sẽ tạm ngừng hoạt động nhưng vẫn giữ nguyên thành viên và dữ liệu cũ."
        : "Nhóm sẽ hoạt động trở lại.";

    Alert.alert(title, body, [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xác nhận",
        style: confirmArchive ? "destructive" : "default",
        onPress: () => {
          setActionBusy(true);
          void marketingApi
            .updateTeamStatus(groupId, nextStatus)
            .then(async () => {
              toast.show({
                message: confirmArchive
                  ? "Đã lưu trữ nhóm"
                  : isActive
                    ? "Đã tạm ngừng hoạt động nhóm"
                    : "Đã kích hoạt lại nhóm",
                variant: "success",
              });
              await loadAll(true);
              void fetchGroups();
              if (confirmArchive) router.back();
            })
            .catch(() => {
              toast.show({
                message: "Không thể cập nhật trạng thái nhóm",
                variant: "error",
              });
            })
            .finally(() => setActionBusy(false));
        },
      },
    ]);
  };

  const handleFabAction = (action: TeamDetailActionId) => {
    switch (action) {
      case "edit_info":
        if (!canUpdateTeam) {
          toast.show({
            message: "Bạn chưa có quyền chỉnh sửa thông tin nhóm",
            variant: "error",
          });
          return;
        }
        setEditName(team?.name ?? "");
        setEditDescription(team?.description ?? "");
        setEditTeamSheetOpen(true);
        break;
      case "setup_kpi":
        router.push(`/marketing/groups/${groupId}/kpi` as Href);
        break;
      case "view_report":
        setActiveTab("overview");
        break;
      case "toggle_status":
        if (!canUpdateTeam) {
          toast.show({
            message: "Bạn chưa có quyền đổi trạng thái nhóm",
            variant: "error",
          });
          return;
        }
        handleToggleTeamStatus(false);
        break;
      case "delete_team":
        if (!canUpdateTeam) {
          toast.show({
            message: "Bạn chưa có quyền xóa nhóm",
            variant: "error",
          });
          return;
        }
        handleToggleTeamStatus(true);
        break;
    }
  };

  if (loading && !team) {
    return (
      <StackScreenLayout title="Chi tiết nhóm">
        <View style={styles.stateBox}>
          <MarketingDetailSkeleton />
        </View>
      </StackScreenLayout>
    );
  }

  if (loadError && !team) {
    return (
      <StackScreenLayout title="Chi tiết nhóm">
        <View style={styles.stateBox}>
          <AdminInfoBanner tone="warning">{loadError}</AdminInfoBanner>
          <AdminButton
            label="Thử lại"
            variant="secondary"
            onPress={() => void loadAll(false)}
          />
        </View>
      </StackScreenLayout>
    );
  }

  return (
    <StackScreenLayout
      title={team?.name ?? "Chi tiết nhóm"}
      refreshing={refreshing}
      onRefresh={() => loadAll(true)}
      rightActions={<DefaultHeaderActions />}
      contentContainerStyle={styles.scrollContent}
      floatingContent={
        <TeamDetailActionFab
          isActive={isActive}
          onSelectAction={handleFabAction}
        />
      }
    >
      {/* Header Card */}
      {activeTab === "members" ? (
        <View style={styles.headerCard}>
          <View style={styles.leaderHeaderRow}>
            <View style={styles.leaderHeaderCopy}>
              <ThemedText type="caption" style={styles.mutedText}>
                Trưởng nhóm
              </ThemedText>
              <ThemedText type="title">
                {leaderDisplayName ?? "Chưa phân công"}
              </ThemedText>
              <ThemedText type="caption" style={styles.mutedText}>
                {members.length} thành viên ·{" "}
                {isActive ? "Đang hoạt động" : "Tạm ngưng"}
              </ThemedText>
            </View>
            {canUpdateMembers ? (
              <Pressable
                accessibilityRole="button"
                disabled={offline}
                onPress={() => setLeaderSheetOpen(true)}
                style={({ pressed }) => [
                  styles.changeLeaderPill,
                  activeEffect(pressed, "pressedScale"),
                ]}
              >
                <ThemedText
                  type="featureLabel"
                  style={styles.changeLeaderPillText}
                >
                  Thay đổi
                </ThemedText>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : (
        <View style={styles.headerCard}>
          <View style={styles.identityRow}>
            <View style={styles.groupIconBox}>
              <AppIcon
                icon={<Users2 />}
                size={24}
                color={Colors.light.textSecondary}
              />
            </View>
            <View style={styles.identityCopy}>
              <ThemedText type="title" numberOfLines={1}>
                {team?.name ?? "Nhóm Marketing"}
              </ThemedText>
              <ThemedText type="caption" style={styles.mutedText} numberOfLines={1}>
                {team?.description || "Marketing · Toàn trung tâm"}
              </ThemedText>
            </View>
            <AdminChip
              label={isActive ? "Hoạt động" : "Tạm ngưng"}
              tone={isActive ? "success" : "neutral"}
            />
          </View>

          <View style={styles.leaderRow}>
            <ThemedText type="bodySmall" style={styles.mutedText}>
              Trưởng nhóm
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                if (members.length > 0 && canUpdateMembers) {
                  setLeaderSheetOpen(true);
                } else {
                  setActiveTab("members");
                }
              }}
              style={({ pressed }) => activeEffect(pressed, "pressed")}
            >
              <ThemedText
                type="featureLabel"
                style={
                  leaderDisplayName
                    ? styles.leaderAssignedText
                    : styles.leaderUnassignedText
                }
              >
                {leaderDisplayName ?? "Chưa phân công ›"}
              </ThemedText>
            </Pressable>
          </View>
        </View>
      )}

      {/* 3 Tab SegmentedControl */}
      <SegmentedControl
        options={GROUP_DETAIL_TABS}
        value={activeTab}
        onChange={setActiveTab}
      />

      {activeTab === "overview" ? (
        <View style={styles.tabSection}>
          {/* 2x2 KPI Summary Cards */}
          <View style={styles.kpiGrid}>
            <View style={styles.summaryCard}>
              <ThemedText type="caption" style={styles.mutedText}>
                Thành viên
              </ThemedText>
              <ThemedText type="heading" style={styles.summaryValue}>
                {members.length}
              </ThemedText>
            </View>
            <View style={styles.summaryCard}>
              <ThemedText type="caption" style={styles.mutedText}>
                Kênh được sử dụng
              </ThemedText>
              <ThemedText type="heading" style={styles.summaryValue}>
                {assignedChannels.length}
              </ThemedText>
            </View>
            <View style={styles.summaryCard}>
              <ThemedText type="caption" style={styles.mutedText}>
                Đã đóng phí
              </ThemedText>
              <ThemedText type="heading" style={styles.summaryValue}>
                {team?.monthlyPaid ?? 0}
              </ThemedText>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                router.push(`/marketing/groups/${groupId}/kpi` as Href)
              }
              style={({ pressed }) => [
                styles.summaryCard,
                activeEffect(pressed, "pressedScale"),
              ]}
            >
              <ThemedText type="caption" style={styles.mutedText}>
                KPI tuyển sinh
              </ThemedText>
              <ThemedText type="title" style={styles.summaryValue}>
                {hasMonthlyKpi ? `${monthlyKpiTarget}` : "Chưa giao"}
              </ThemedText>
            </Pressable>
          </View>

          {setupIncomplete ? (
            <View style={styles.sectionBlock}>
              <ThemedText type="title">Thiết lập nhóm</ThemedText>
              <NavigationMenu>
                <NavigationMenuItem
                  icon={<Users2 />}
                  title="Thêm thành viên"
                  subtitle={
                    members.length === 0
                      ? "Nhóm hiện chưa có nhân sự"
                      : `Đã có ${members.length} thành viên`
                  }
                  onPress={openAddMemberScreen}
                />
                <NavigationMenuItem
                  icon={<Crown />}
                  title="Phân công trưởng nhóm"
                  subtitle={
                    leaderDisplayName
                      ? `Hiện tại: ${leaderDisplayName}`
                      : "Chọn từ thành viên đã thêm"
                  }
                  onPress={() => {
                    if (members.length > 0) setLeaderSheetOpen(true);
                    else openAddMemberScreen();
                  }}
                />
                <NavigationMenuItem
                  icon={<Trophy />}
                  title="Gắn kênh và thiết lập KPI"
                  subtitle="Chuẩn bị cho việc theo dõi hiệu suất"
                  onPress={() =>
                    router.push(`/marketing/groups/${groupId}/kpi` as Href)
                  }
                />
              </NavigationMenu>
            </View>
          ) : (
            <View style={styles.card}>
              <ThemedText type="featureLabel">Tiến độ chỉ tiêu nhóm</ThemedText>
              <View style={styles.progressItem}>
                <View style={styles.progressHeader}>
                  <ThemedText type="bodySmall" style={styles.mutedText}>
                    Tuyển sinh tháng
                  </ThemedText>
                  <ThemedText type="featureLabel">
                    {team?.monthlyPaid ?? 0}/{monthlyKpiTarget}
                  </ThemedText>
                </View>
                <MarketingProgressBar
                  progress={
                    monthlyKpiTarget ? (team?.monthlyPaid ?? 0) / monthlyKpiTarget : 0
                  }
                  color={Colors.light.primary}
                />
              </View>
              {weeklyContentKpiTarget != null && weeklyContentKpiTarget > 0 ? (
                <View style={styles.progressItem}>
                  <View style={styles.progressHeader}>
                    <ThemedText type="bodySmall" style={styles.mutedText}>
                      Nội dung tuần
                    </ThemedText>
                    <ThemedText type="featureLabel">
                      {team?.weeklyContentDone ?? 0}/{weeklyContentKpiTarget}
                    </ThemedText>
                  </View>
                  <MarketingProgressBar
                    progress={
                      (team?.weeklyContentDone ?? 0) / weeklyContentKpiTarget
                    }
                    color={Colors.light.info}
                  />
                </View>
              ) : null}
            </View>
          )}
        </View>
      ) : activeTab === "members" ? (
        <View style={styles.tabSection}>
          <AdminSearchField
            value={memberSearch}
            onChangeText={setMemberSearch}
            placeholder="Tìm kiếm thành viên..."
            clearButtonMode="while-editing"
          />

          <View style={styles.sectionHeaderRow}>
            <ThemedText type="title">
              Danh sách thành viên ({filteredMembers.length})
            </ThemedText>
            {canManageMembers ? (
              <Pressable
                accessibilityRole="button"
                onPress={openAddMemberScreen}
                style={({ pressed }) => [
                  styles.primaryPillBtn,
                  activeEffect(pressed, "pressedScale"),
                ]}
              >
                <ThemedText type="featureLabel" style={styles.primaryPillBtnText}>
                  + Thêm
                </ThemedText>
              </Pressable>
            ) : null}
          </View>

          {filteredMembers.length === 0 ? (
            <AdminEmptyState
              message={
                memberSearch.trim()
                  ? "Không tìm thấy thành viên phù hợp."
                  : "Nhóm chưa có thành viên nào."
              }
            />
          ) : (
            <View style={styles.card}>
              {filteredMembers.map((member, idx) => {
                const name = member.fullName?.trim() || member.userId;
                const isLeader = member.role === "LEADER";
                return (
                  <View
                    key={member.marketingTeamMemberId}
                    style={[styles.memberRow, idx > 0 && styles.rowBorder]}
                  >
                    <UserAvatar name={name} mode="initials" size={40} />
                    <View style={styles.memberCopy}>
                      <ThemedText type="featureLabel" numberOfLines={1}>
                        {name}
                      </ThemedText>
                      <ThemedText
                        type="caption"
                        style={
                          isLeader ? styles.leaderRoleText : styles.mutedText
                        }
                      >
                        {isLeader ? "Trưởng nhóm" : "Thành viên"}
                      </ThemedText>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Tùy chọn cho ${name}`}
                      hitSlop={8}
                      onPress={() => setSelectedMemberForMenu(member)}
                      style={({ pressed }) => [
                        styles.dotsBtn,
                        activeEffect(pressed, "pressed"),
                      ]}
                    >
                      <ThreeDotsIcon />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      ) : (
        <View style={styles.tabSection}>
          <View style={styles.headerCard}>
            <View style={styles.channelsTopRow}>
              <View>
                <ThemedText type="caption" style={styles.mutedText}>
                  Kênh nhóm được sử dụng
                </ThemedText>
                <ThemedText type="heading" style={styles.summaryValue}>
                  {assignedChannels.length}
                </ThemedText>
              </View>
              {canManageChannels ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setAttachChannelsOpen(true)}
                  style={({ pressed }) => [
                    styles.primaryPillBtn,
                    activeEffect(pressed, "pressedScale"),
                  ]}
                >
                  <ThemedText
                    type="featureLabel"
                    style={styles.primaryPillBtnText}
                  >
                    + Gắn kênh
                  </ThemedText>
                </Pressable>
              ) : null}
            </View>
          </View>

          <View style={styles.sectionBlock}>
            <ThemedText type="title">Đang sử dụng</ThemedText>
            {assignedChannels.length === 0 ? (
              <AdminEmptyState message="Nhóm chưa được gắn kênh Marketing nào." />
            ) : (
              <View style={styles.card}>
                {assignedChannels.map((channel, idx) => {
                  const otherTeamsCount = Math.max(
                    0,
                    channel.marketingTeamIds.length - 1,
                  );
                  return (
                    <View
                      key={channel.marketingSocialAccountId}
                      style={[styles.memberRow, idx > 0 && styles.rowBorder]}
                    >
                      <SocialPlatformBadge
                        platform={channel.platform}
                        shape="rounded"
                        size={42}
                      />
                      <View style={styles.memberCopy}>
                        <ThemedText type="featureLabel" numberOfLines={1}>
                          {channel.displayName}
                        </ThemedText>
                        <ThemedText type="caption" style={styles.mutedText}>
                          {SOCIAL_PLATFORM_META[channel.platform].label}
                        </ThemedText>
                        <ThemedText type="caption" style={styles.mutedText}>
                          {otherTeamsCount > 0
                            ? `Dùng chung với ${otherTeamsCount} nhóm khác`
                            : "Riêng nhóm này"}
                        </ThemedText>
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Tùy chọn cho ${channel.displayName}`}
                        hitSlop={8}
                        onPress={() => setSelectedChannelForMenu(channel)}
                        style={({ pressed }) => [
                          styles.dotsBtn,
                          activeEffect(pressed, "pressed"),
                        ]}
                      >
                        <ThreeDotsIcon />
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          <View style={styles.sectionBlock}>
            <ThemedText type="title">Thao tác khác</ThemedText>
            <NavigationMenu>
              <NavigationMenuItem
                icon={<VideoPlay />}
                title="Xem nội dung của nhóm"
                onPress={() =>
                  router.push("/marketing/content/published" as Href)
                }
              />
              <NavigationMenuItem
                icon={<Ranking />}
                title="Mở quản lý kênh Marketing"
                onPress={() =>
                  router.push("/marketing/social-accounts" as Href)
                }
              />
            </NavigationMenu>
          </View>
        </View>
      )}

      {/* BottomSheet chọn trưởng nhóm */}
      <BottomSheetWindow
        visible={leaderSheetOpen}
        title="Chọn trưởng nhóm"
        accessibilityLabel="Chọn trưởng nhóm"
        backdropAccessibilityLabel="Đóng chọn trưởng nhóm"
        onClose={() => setLeaderSheetOpen(false)}
      >
        <View style={styles.sheetList}>
          {members.length === 0 ? (
            <AdminEmptyState message="Hãy thêm thành viên vào nhóm trước khi chọn trưởng nhóm." />
          ) : (
            members.map((member, idx) => {
              const isCurrent = member.role === "LEADER";
              const name = member.fullName?.trim() || member.userId;
              return (
                <Pressable
                  key={member.marketingTeamMemberId}
                  accessibilityRole="button"
                  disabled={actionBusy}
                  onPress={() => {
                    if (!isCurrent) void handleAssignLeader(member.userId);
                    else setLeaderSheetOpen(false);
                  }}
                  style={({ pressed }) => [
                    styles.sheetActionRow,
                    idx > 0 && styles.rowBorder,
                    activeEffect(pressed, "pressedHighlight"),
                  ]}
                >
                  <UserAvatar name={name} mode="initials" size={36} />
                  <ThemedText type="body" style={styles.sheetRowTitle}>
                    {name}
                  </ThemedText>
                  {isCurrent ? (
                    <AppIcon
                      icon={<Check />}
                      size={18}
                      color={Colors.light.primary}
                    />
                  ) : null}
                </Pressable>
              );
            })
          )}
        </View>
      </BottomSheetWindow>

      {/* BottomSheet hành động thành viên (Ảnh 4) */}
      <BottomSheetWindow
        visible={Boolean(selectedMemberForMenu)}
        title={`Menu khi chọn ${selectedMemberForMenu?.fullName?.trim() || "thành viên"}`}
        accessibilityLabel="Hành động thành viên"
        backdropAccessibilityLabel="Đóng hành động thành viên"
        onClose={() => setSelectedMemberForMenu(null)}
      >
        {selectedMemberForMenu ? (
          <View style={styles.sheetList}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                const userId = selectedMemberForMenu.userId;
                setSelectedMemberForMenu(null);
                router.push(`/marketing/staff/${userId}` as Href);
              }}
              style={({ pressed }) => [
                styles.sheetActionRow,
                activeEffect(pressed, "pressedHighlight"),
              ]}
            >
              <AppIcon
                icon={<Ranking />}
                size={20}
                color={Colors.light.textSecondary}
              />
              <ThemedText type="body" style={styles.sheetRowTitle}>
                Xem hiệu suất nhân sự
              </ThemedText>
            </Pressable>

            {canUpdateMembers && selectedMemberForMenu.role !== "LEADER" ? (
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  void handleAssignLeader(selectedMemberForMenu.userId)
                }
                style={({ pressed }) => [
                  styles.sheetActionRow,
                  styles.rowBorder,
                  activeEffect(pressed, "pressedHighlight"),
                ]}
              >
                <AppIcon
                  icon={<Crown />}
                  size={20}
                  color={Colors.light.textSecondary}
                />
                <ThemedText type="body" style={styles.sheetRowTitle}>
                  Đặt làm trưởng nhóm
                </ThemedText>
              </Pressable>
            ) : null}

            {canUpdateMembers ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => handleRemoveMember(selectedMemberForMenu)}
                style={({ pressed }) => [
                  styles.sheetActionRow,
                  styles.rowBorder,
                  activeEffect(pressed, "pressedHighlight"),
                ]}
              >
                <AppIcon icon={<Trash />} size={20} color={Colors.light.error} />
                <ThemedText
                  type="body"
                  style={[styles.sheetRowTitle, { color: Colors.light.error }]}
                >
                  Gỡ khỏi nhóm
                </ThemedText>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </BottomSheetWindow>

      {/* BottomSheet gắn kênh cho nhóm */}
      <AttachTeamChannelsSheet
        visible={attachChannelsOpen}
        teamId={groupId}
        teamName={team?.name ?? "Nhóm"}
        allChannels={channelsQuery.items}
        busy={channelActions.busy}
        onConfirm={handleConfirmChannels}
        onClose={() => setAttachChannelsOpen(false)}
      />

      {/* BottomSheet hành động kênh trong nhóm */}
      <BottomSheetWindow
        visible={Boolean(selectedChannelForMenu)}
        title={selectedChannelForMenu?.displayName ?? "Tùy chọn kênh"}
        accessibilityLabel="Tùy chọn kênh của nhóm"
        backdropAccessibilityLabel="Đóng tùy chọn kênh"
        onClose={() => setSelectedChannelForMenu(null)}
      >
        {selectedChannelForMenu ? (
          <View style={styles.sheetList}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                const channelId =
                  selectedChannelForMenu.marketingSocialAccountId;
                setSelectedChannelForMenu(null);
                router.push(`/marketing/social-accounts/${channelId}` as Href);
              }}
              style={({ pressed }) => [
                styles.sheetActionRow,
                activeEffect(pressed, "pressedHighlight"),
              ]}
            >
              <AppIcon
                icon={<Ranking />}
                size={20}
                color={Colors.light.textSecondary}
              />
              <ThemedText type="body" style={styles.sheetRowTitle}>
                Xem chi tiết kênh
              </ThemedText>
            </Pressable>

            {canManageChannels ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => handleDetachChannel(selectedChannelForMenu)}
                style={({ pressed }) => [
                  styles.sheetActionRow,
                  styles.rowBorder,
                  activeEffect(pressed, "pressedHighlight"),
                ]}
              >
                <AppIcon icon={<Trash />} size={20} color={Colors.light.error} />
                <ThemedText
                  type="body"
                  style={[styles.sheetRowTitle, { color: Colors.light.error }]}
                >
                  Gỡ kênh khỏi nhóm
                </ThemedText>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </BottomSheetWindow>

      {/* BottomSheet chỉnh sửa thông tin nhóm */}
      <BottomSheetWindow
        visible={editTeamSheetOpen}
        title="Chỉnh sửa thông tin nhóm"
        accessibilityLabel="Chỉnh sửa thông tin nhóm"
        backdropAccessibilityLabel="Đóng chỉnh sửa thông tin nhóm"
        keyboardAware
        onClose={() => {
          if (!actionBusy) setEditTeamSheetOpen(false);
        }}
        footer={
          <FloatingActionBar
            placement="sheet"
            actions={[
              {
                label: "Lưu thông tin",
                requiresNetwork: true,
                variant: "primary",
                disabled: !editName.trim() || actionBusy,
                loading: actionBusy,
                onPress: () => void handleSaveTeamInfo(),
              },
            ]}
          />
        }
      >
        <View style={styles.editForm}>
          <AdminField
            label="Tên nhóm"
            value={editName}
            onChangeText={setEditName}
            editable={!actionBusy}
            placeholder="Nhập tên nhóm"
          />
          <AdminField
            label="Mô tả"
            value={editDescription}
            onChangeText={setEditDescription}
            editable={!actionBusy}
            multiline
            placeholder="Nhập mô tả nhóm..."
          />
        </View>
      </BottomSheetWindow>
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 110,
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
  groupIconBox: {
    width: 46,
    height: 46,
    borderRadius: radii.md,
    borderCurve: "continuous",
    backgroundColor: Colors.light.backgroundElement,
    alignItems: "center",
    justifyContent: "center",
  },
  identityCopy: {
    flex: 1,
    gap: 2,
  },
  leaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: hexToRgba(Colors.light.divider, 0.8),
  },
  leaderAssignedText: {
    color: Colors.light.text,
  },
  leaderUnassignedText: {
    color: Colors.light.primary,
  },
  leaderHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  leaderHeaderCopy: {
    flex: 1,
    gap: 2,
  },
  changeLeaderPill: {
    backgroundColor: hexToRgba(Colors.light.primary, 0.1),
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.md,
  },
  changeLeaderPillText: {
    color: Colors.light.primary,
  },
  mutedText: {
    color: Colors.light.textSecondary,
  },
  tabSection: {
    gap: 14,
  },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  summaryCard: {
    width: "48%",
    flexGrow: 1,
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.7),
    padding: 14,
    gap: 6,
  },
  summaryValue: {
    fontWeight: "800",
    color: Colors.light.text,
  },
  sectionBlock: {
    gap: 10,
  },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.7),
    padding: 14,
    gap: 10,
  },
  progressItem: {
    gap: 6,
  },
  progressHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  primaryPillBtn: {
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
  },
  primaryPillBtnText: {
    color: Colors.light.surface,
  },
  memberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 8,
  },
  rowBorder: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: hexToRgba(Colors.light.divider, 0.8),
  },
  memberCopy: {
    flex: 1,
    gap: 2,
  },
  leaderRoleText: {
    color: Colors.light.primary,
    fontWeight: "600",
  },
  dotsBtn: {
    padding: 8,
  },
  dotsWrap: {
    gap: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  dot: {
    width: 3.5,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: Colors.light.textSecondary,
  },
  channelsTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  sheetList: {
    paddingBottom: 16,
  },
  sheetActionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 4,
  },
  sheetRowTitle: {
    flex: 1,
  },
  editForm: {
    paddingTop: 8,
    paddingBottom: 16,
    gap: 14,
  },
});
