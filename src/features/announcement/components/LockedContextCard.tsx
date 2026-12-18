import { StyleSheet, View } from "react-native";
import { Lock } from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, radii } from "@/theme";

import type { AnnouncementSelectedTarget } from "../domain/announcement.types";
import { TARGET_TYPE_LABELS, targetKey } from "../domain/announcementTargets";

type LockedContextCardProps = {
  targets: readonly AnnouncementSelectedTarget[];
};

/** Read-only context ("Buổi tập · name · date·time 🔒") shown in the sheet. */
export function LockedContextCard({ targets }: LockedContextCardProps) {
  return (
    <View
      style={styles.card}
      accessibilityRole="summary"
      accessibilityLabel="Phạm vi gửi đã được khóa"
    >
      <View style={styles.list}>
        {targets.map((target) => (
          <View key={targetKey(target)} style={styles.copy}>
            <ThemedText type="caption" themeColor="textSecondary">
              {TARGET_TYPE_LABELS[target.type]}
            </ThemedText>
            <ThemedText type="featureLabel" numberOfLines={2}>
              {target.displayName}
            </ThemedText>
            {target.subtitle ? (
              <ThemedText type="bodySmall" themeColor="textSecondary">
                {target.subtitle}
              </ThemedText>
            ) : null}
          </View>
        ))}
      </View>
      <AppIcon icon={<Lock />} size={20} color={Colors.light.textSecondary} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: radii.md,
    backgroundColor: Colors.light.backgroundSelected,
  },
  list: { flex: 1, gap: 8 },
  copy: { gap: 2 },
});
