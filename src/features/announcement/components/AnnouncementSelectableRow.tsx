import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { CheckboxMark } from "@/shared/ui/Checkbox";

type AnnouncementSelectableRowProps = {
  selected: boolean;
  label: string;
  onPress: () => void;
  children: ReactNode;
};

/** Wraps an existing list item so the whole row toggles a checkbox. */
export function AnnouncementSelectableRow({
  selected,
  label,
  onPress,
  children,
}: AnnouncementSelectableRowProps) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={styles.row}
    >
      <CheckboxMark checked={selected} />
      <View style={styles.content} pointerEvents="none">
        {children}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  content: { flex: 1 },
});
