import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Check, Users2 } from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import {
  AdminEmptyState,
  AdminSearchField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors, activeEffect, hexToRgba, radii } from "@/theme";

export interface ChannelTeamCandidate {
  id: string;
  name: string;
  memberCount?: number;
}

export function AddChannelTeamsSheet({
  visible,
  channelName,
  allTeams,
  assignedTeamIds,
  busy,
  onSubmit,
  onClose,
}: {
  visible: boolean;
  channelName: string;
  allTeams: readonly ChannelTeamCandidate[];
  assignedTeamIds: readonly string[];
  busy: boolean;
  onSubmit: (newTeamIds: string[]) => Promise<void> | void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    if (!visible) {
      setSearch("");
      setSelectedIds([]);
    }
  }, [visible]);

  const filteredTeams = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return allTeams;
    return allTeams.filter((team) => team.name.toLowerCase().includes(query));
  }, [allTeams, search]);

  const handleClose = () => {
    if (busy) return;
    setSearch("");
    setSelectedIds([]);
    onClose();
  };

  const toggleTeam = (teamId: string) => {
    if (busy || assignedTeamIds.includes(teamId)) return;
    setSelectedIds((prev) =>
      prev.includes(teamId)
        ? prev.filter((id) => id !== teamId)
        : [...prev, teamId],
    );
  };

  const handleSubmit = () => {
    if (selectedIds.length === 0 || busy) return;
    void onSubmit(selectedIds);
  };

  return (
    <BottomSheetWindow
      visible={visible}
      title="Thêm nhóm quản lý"
      accessibilityLabel="Thêm nhóm quản lý"
      backdropAccessibilityLabel="Đóng thêm nhóm quản lý"
      keyboardAware
      onClose={handleClose}
      footer={
        <FloatingActionBar
          placement="sheet"
          actions={[
            {
              label: "Thêm nhóm đã chọn",
              requiresNetwork: true,
              variant: "primary",
              disabled: selectedIds.length === 0 || busy,
              loading: busy,
              onPress: handleSubmit,
            },
          ]}
        />
      }
    >
      <View style={styles.content}>
        <ThemedText type="caption" style={styles.subtitle}>
          Kênh: {channelName}
        </ThemedText>

        <AdminSearchField
          value={search}
          onChangeText={setSearch}
          placeholder="Tìm nhóm Marketing..."
          clearButtonMode="while-editing"
        />

        {filteredTeams.length === 0 ? (
          <AdminEmptyState
            message={
              search.trim()
                ? "Không tìm thấy nhóm phù hợp."
                : "Chưa có nhóm Marketing nào."
            }
          />
        ) : (
          <View style={styles.list}>
            {filteredTeams.map((team, idx) => {
              const isAssigned = assignedTeamIds.includes(team.id);
              const isSelected = selectedIds.includes(team.id);
              const subLabel = isAssigned
                ? "Đã được sử dụng"
                : team.memberCount != null
                  ? `${team.memberCount} thành viên`
                  : "Nhóm Marketing";

              return (
                <Pressable
                  key={team.id}
                  accessibilityRole="checkbox"
                  accessibilityLabel={team.name}
                  accessibilityState={{
                    checked: isAssigned || isSelected,
                    disabled: isAssigned || busy,
                  }}
                  disabled={isAssigned || busy}
                  onPress={() => toggleTeam(team.id)}
                  style={({ pressed }) => [
                    styles.row,
                    idx > 0 && styles.rowBorder,
                    !isAssigned && activeEffect(pressed, "pressedHighlight"),
                  ]}
                >
                  <View style={styles.iconBox}>
                    <AppIcon
                      icon={<Users2 />}
                      size={20}
                      color={isAssigned ? Colors.light.textSecondary : Colors.light.text}
                    />
                  </View>

                  <View style={styles.rowCopy}>
                    <ThemedText
                      type="featureLabel"
                      numberOfLines={1}
                      style={isAssigned ? styles.mutedTitle : undefined}
                    >
                      {team.name}
                    </ThemedText>
                    <ThemedText type="caption" style={styles.subtitle}>
                      {subLabel}
                    </ThemedText>
                  </View>

                  <View
                    style={[
                      styles.checkCircle,
                      isAssigned
                        ? styles.checkCircleAssigned
                        : isSelected
                          ? styles.checkCircleSelected
                          : styles.checkCircleUnselected,
                    ]}
                  >
                    {isAssigned || isSelected ? (
                      <AppIcon
                        icon={<Check />}
                        size={13}
                        color={Colors.light.surface}
                      />
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>
    </BottomSheetWindow>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 4,
    paddingBottom: 16,
    gap: 14,
  },
  subtitle: {
    color: Colors.light.textSecondary,
  },
  list: {
    marginTop: 2,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    minHeight: 60,
  },
  rowBorder: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: hexToRgba(Colors.light.divider, 0.8),
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    borderCurve: "continuous",
    backgroundColor: Colors.light.backgroundElement,
    alignItems: "center",
    justifyContent: "center",
  },
  rowCopy: {
    flex: 1,
    gap: 2,
  },
  mutedTitle: {
    color: Colors.light.textSecondary,
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  checkCircleAssigned: {
    backgroundColor: "#A3A3A3",
  },
  checkCircleSelected: {
    backgroundColor: Colors.light.primary,
  },
  checkCircleUnselected: {
    borderWidth: 1.5,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
  },
});
