import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Check } from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { AdminEmptyState } from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors, activeEffect, hexToRgba } from "@/theme";
import type { SocialAccount } from "../api/socialAccounts.api";
import { SOCIAL_TOKEN_ENTRY_ENABLED } from "../constants/socialTokenEntry";
import {
  SOCIAL_PLATFORM_META,
  SocialPlatformBadge,
} from "./SocialPlatformBadge";

export function AttachTeamChannelsSheet({
  visible,
  teamId,
  teamName,
  allChannels,
  busy,
  onConfirm,
  onClose,
}: {
  visible: boolean;
  teamId: string;
  teamName: string;
  allChannels: readonly SocialAccount[];
  busy: boolean;
  onConfirm: (selectedChannelIds: string[]) => Promise<void> | void;
  onClose: () => void;
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    if (visible) {
      setSelectedIds(
        allChannels
          .filter((c) => c.marketingTeamIds.includes(teamId))
          .map((c) => c.marketingSocialAccountId),
      );
    }
  }, [allChannels, teamId, visible]);

  const toggleChannel = (channelId: string) => {
    if (busy) return;
    setSelectedIds((prev) =>
      prev.includes(channelId)
        ? prev.filter((id) => id !== channelId)
        : [...prev, channelId],
    );
  };

  return (
    <BottomSheetWindow
      visible={visible}
      title={`Gắn kênh cho ${teamName}`}
      accessibilityLabel={`Gắn kênh cho ${teamName}`}
      backdropAccessibilityLabel="Đóng gắn kênh cho nhóm"
      onClose={() => {
        if (!busy) onClose();
      }}
      footer={
        <FloatingActionBar
          placement="sheet"
          actions={[
            {
              label: `Xác nhận cấu hình nhóm (${selectedIds.length} kênh)`,
              requiresNetwork: true,
              variant: "primary",
              disabled: busy,
              loading: busy,
              onPress: () => void onConfirm(selectedIds),
            },
          ]}
        />
      }
    >
      <View style={styles.content}>
        <ThemedText type="caption" style={styles.subtitle}>
          Chọn từ các kênh đã được trung tâm kết nối.
        </ThemedText>

        {allChannels.length === 0 ? (
          <AdminEmptyState
            message={
              SOCIAL_TOKEN_ENTRY_ENABLED
                ? "Chưa có kênh nào được kết nối trong trung tâm. Hãy thêm kênh ở mục Quản lý kênh trước."
                : "Chưa có kênh nào được kết nối trong trung tâm."
            }
          />
        ) : (
          <View style={styles.list}>
            {allChannels.map((channel, idx) => {
              const isSelected = selectedIds.includes(
                channel.marketingSocialAccountId,
              );
              return (
                <Pressable
                  key={channel.marketingSocialAccountId}
                  accessibilityRole="checkbox"
                  accessibilityLabel={channel.displayName}
                  accessibilityState={{ checked: isSelected, disabled: busy }}
                  disabled={busy}
                  onPress={() => toggleChannel(channel.marketingSocialAccountId)}
                  style={({ pressed }) => [
                    styles.row,
                    idx > 0 && styles.rowBorder,
                    activeEffect(pressed, "pressedHighlight"),
                  ]}
                >
                  <SocialPlatformBadge
                    platform={channel.platform}
                    shape="rounded"
                    size={40}
                  />
                  <View style={styles.rowCopy}>
                    <ThemedText type="featureLabel" numberOfLines={1}>
                      {channel.displayName}
                    </ThemedText>
                    <ThemedText type="caption" style={styles.subtitle}>
                      {SOCIAL_PLATFORM_META[channel.platform].label}
                    </ThemedText>
                  </View>
                  <View
                    style={[
                      styles.checkCircle,
                      isSelected
                        ? styles.checkCircleSelected
                        : styles.checkCircleUnselected,
                    ]}
                  >
                    {isSelected ? (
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
  rowCopy: {
    flex: 1,
    gap: 2,
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  checkCircleSelected: {
    backgroundColor: Colors.light.text,
  },
  checkCircleUnselected: {
    borderWidth: 1.5,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
  },
});
