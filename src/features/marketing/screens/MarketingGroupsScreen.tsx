import { useEffect, useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { AddCircle, ChevronRight, Users2 } from "reicon-react-native";
import { useRouter, type Href } from "expo-router";

import { Permission, useCan } from "@/features/authorization";
import { DefaultHeaderActions } from "@/routes/navigation/components/DefaultHeaderActions";
import { HeaderActionButton } from "@/routes/navigation/components/HeaderActionButton";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AppIcon } from "@/shared/ui/AppIcon";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import {
  Colors,
  activeEffect,
  hexToRgba,
  radii,
  typography,
} from "@/theme";
import { MarketingProgressBar } from "../components/MarketingPrimitives";
import { MarketingTeamSkeleton } from "../components/MarketingSkeletons";
import { useMarketingStore } from "../store/marketing.store";

export function MarketingGroupsScreen() {
  const router = useRouter();
  const canReadTeam = useCan(Permission.MARKETING_TEAM_READ);
  const canCreateTeam = useCan(Permission.MARKETING_TEAM_CREATE);
  const groups = useMarketingStore((s) => s.groups);
  const staff = useMarketingStore((s) => s.staff);
  const isLoading = useMarketingStore((s) => s.isLoading);
  const fetchGroups = useMarketingStore((s) => s.fetchGroups);
  const createGroup = useMarketingStore((s) => s.createGroup);

  useEffect(() => {
    if (canReadTeam) void fetchGroups();
  }, [canReadTeam, fetchGroups]);

  const [createOpen, setCreateOpen] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [leaderId, setLeaderId] = useState(staff[0]?.id ?? "staff-1");
  const [targetInput, setTargetInput] = useState("15");

  const handleCreate = () => {
    const parsedTarget = parseInt(targetInput, 10) || 15;
    if (!groupName.trim()) return;
    createGroup(groupName, leaderId, parsedTarget);
    setGroupName("");
    setCreateOpen(false);
  };

  return (
    <StackScreenLayout
      title="Nhóm Marketing"
      refreshing={isLoading}
      onRefresh={() => (canReadTeam ? fetchGroups() : Promise.resolve())}
      rightActions={[
        ...(canCreateTeam
          ? [
              <HeaderActionButton
                key="create-group"
                requiresNetwork
                icon={<AddCircle />}
                label="Tạo nhóm Marketing"
                onPress={() => setCreateOpen(true)}
              />,
            ]
          : []),
        <DefaultHeaderActions key="default-header-actions" />,
      ]}
      contentContainerStyle={styles.scrollContent}
    >
      {isLoading && groups.length === 0 ? (
        <MarketingTeamSkeleton />
      ) : null}
      {groups.map((group) => {
        const paidProgress =
          group.monthlyTarget > 0 ? group.monthlyPaid / group.monthlyTarget : 0;
        const contentProgress =
          group.weeklyContentTarget > 0
            ? group.weeklyContentDone / group.weeklyContentTarget
            : 0;

        return (
          <Pressable
            key={group.id}
            accessibilityRole="button"
            onPress={() => router.push(`/marketing/groups/${group.id}` as Href)}
            style={({ pressed }) => [
              styles.groupCard,
              activeEffect(pressed, "pressedScale"),
            ]}
          >
            <View style={styles.groupHeader}>
              <View style={styles.groupIconBox}>
                <AppIcon
                  icon={<Users2 />}
                  size={20}
                  color={Colors.light.textSecondary}
                />
              </View>
              <View style={styles.groupCopy}>
                <ThemedText type="featureLabel">{group.name}</ThemedText>
                <ThemedText type="caption" style={styles.muted}>
                  {group.memberCount} thành viên
                </ThemedText>
              </View>
              <AppIcon
                icon={<ChevronRight />}
                size={16}
                color={Colors.light.textSecondary}
              />
            </View>

            <ThemedText type="caption" style={styles.muted}>
              Trưởng nhóm: {group.leaderName}
            </ThemedText>

            <View style={styles.metricBlock}>
              <ThemedText type="caption" style={styles.muted}>
                Mục tiêu tuyển sinh tháng
              </ThemedText>
              <ThemedText type="title" style={styles.bold}>
                {group.monthlyPaid}/{group.monthlyTarget}
              </ThemedText>
              <MarketingProgressBar
                progress={paidProgress}
                color={Colors.light.header}
                height={6}
              />
            </View>

            <View style={styles.metricBlock}>
              <ThemedText type="caption" style={styles.muted}>
                KPI nội dung tuần
              </ThemedText>
              <ThemedText type="title" style={styles.bold}>
                {group.weeklyContentDone}/{group.weeklyContentTarget}
              </ThemedText>
              <MarketingProgressBar
                progress={contentProgress}
                color="#64748B"
                height={6}
              />
            </View>
          </Pressable>
        );
      })}

      <ThemedText type="caption" style={styles.footnote}>
        Minh họa khi trung tâm mở rộng thành nhiều nhóm.
      </ThemedText>

      <BottomSheetWindow
        visible={createOpen}
        title="Tạo nhóm Marketing"
        onClose={() => setCreateOpen(false)}
        footer={
          <FloatingActionBar
            placement="sheet"
            actions={[
              {
                label: "Tạo nhóm",
                requiresNetwork: true,
                variant: "primary",
                disabled: !groupName.trim(),
                onPress: handleCreate,
              },
            ]}
          />
        }
      >
        <View style={styles.form}>
          <View style={styles.fieldGroup}>
            <ThemedText type="featureLabel">Tên nhóm *</ThemedText>
            <TextInput
              value={groupName}
              onChangeText={setGroupName}
              placeholder="Ví dụ: Nhóm Marketing 3"
              placeholderTextColor={Colors.light.textSecondary}
              style={styles.inputBox}
            />
          </View>

          <View style={styles.fieldGroup}>
            <ThemedText type="featureLabel">Trưởng nhóm</ThemedText>
            <View style={styles.leaderRow}>
              {staff.map((m) => {
                const selected = m.id === leaderId;
                return (
                  <Pressable
                    key={m.id}
                    accessibilityRole="button"
                    onPress={() => setLeaderId(m.id)}
                    style={({ pressed }) => [
                      styles.leaderChip,
                      selected && styles.leaderChipActive,
                      activeEffect(pressed, "pressedScale"),
                    ]}
                  >
                    <ThemedText
                      type="caption"
                      style={selected ? styles.leaderTextActive : styles.leaderText}
                    >
                      {m.name}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <ThemedText type="featureLabel">Mục tiêu tuyển sinh tháng</ThemedText>
            <TextInput
              value={targetInput}
              onChangeText={setTargetInput}
              keyboardType="number-pad"
              style={styles.inputBox}
            />
          </View>
        </View>
      </BottomSheetWindow>
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: 16,
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 14,
  },
  groupCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.65),
    padding: 14,
    gap: 10,
  },
  groupHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  groupIconBox: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: hexToRgba(Colors.light.divider, 0.25),
    alignItems: "center",
    justifyContent: "center",
  },
  groupCopy: {
    flex: 1,
    gap: 2,
  },
  muted: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    fontWeight: "400",
  },
  metricBlock: {
    gap: 4,
  },
  bold: {
    fontWeight: "700",
    color: Colors.light.text,
  },
  footnote: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    fontWeight: "400",
    paddingHorizontal: 4,
  },
  form: {
    gap: 14,
    paddingBottom: 16,
  },
  fieldGroup: {
    gap: 6,
  },
  inputBox: {
    minHeight: 46,
    paddingHorizontal: 14,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
    ...typography.bodySmall,
    color: Colors.light.text,
  },
  leaderRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  leaderChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
  },
  leaderChipActive: {
    backgroundColor: Colors.light.header,
    borderColor: Colors.light.header,
  },
  leaderText: {
    color: Colors.light.text,
    fontSize: 12,
  },
  leaderTextActive: {
    color: Colors.light.surface,
    fontSize: 12,
    fontWeight: "600",
  },
});
