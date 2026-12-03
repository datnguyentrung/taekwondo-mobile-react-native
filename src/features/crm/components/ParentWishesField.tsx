import { useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { Check } from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, fontFamilies, radii } from "@/theme";

export const DEFAULT_PARENT_WISHES = [
  "Rèn luyện sức khỏe",
  "Tăng sự tự tin",
  "Rèn tính kỷ luật",
  "Học kỹ năng tự vệ",
] as const;

export function buildLeadNote(
  selectedWishes: readonly string[],
  otherWish: string,
  otherSelected = true,
): string | null {
  const lines: string[] = [];
  for (const wish of DEFAULT_PARENT_WISHES) {
    if (selectedWishes.includes(wish)) {
      lines.push(wish);
    }
  }
  if (otherSelected) {
    const trimmedOther = otherWish.trim();
    if (trimmedOther.length > 0) {
      lines.push(`Khác: ${trimmedOther}`);
    }
  }
  if (lines.length === 0) return null;
  return lines.join("\n").slice(0, 1000);
}

export function parseLeadNote(note?: string | null): {
  selectedWishes: string[];
  otherSelected: boolean;
  otherWish: string;
} {
  if (!note) {
    return { selectedWishes: [], otherSelected: false, otherWish: "" };
  }
  const selectedWishes: string[] = [];
  const otherLines: string[] = [];
  let otherSelected = false;

  for (const rawLine of note.split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;
    if ((DEFAULT_PARENT_WISHES as readonly string[]).includes(line)) {
      if (!selectedWishes.includes(line)) {
        selectedWishes.push(line);
      }
    } else if (line.startsWith("Khác:")) {
      otherSelected = true;
      const value = line.slice("Khác:".length).trim();
      if (value) otherLines.push(value);
    } else {
      otherSelected = true;
      otherLines.push(line);
    }
  }

  return {
    selectedWishes,
    otherSelected,
    otherWish: otherLines.join("\n"),
  };
}

type ParentWishesFieldProps = {
  selectedWishes: readonly string[];
  onToggleWish: (wish: string) => void;
  otherSelected: boolean;
  onToggleOther: () => void;
  otherWish: string;
  onChangeOtherWish: (value: string) => void;
};

export function ParentWishesField({
  selectedWishes,
  onToggleWish,
  otherSelected,
  onToggleOther,
  otherWish,
  onChangeOtherWish,
}: ParentWishesFieldProps) {
  const [otherFocused, setOtherFocused] = useState(false);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <ThemedText type="bodySmall" style={styles.title}>
          Mong muốn của phụ huynh
        </ThemedText>
        <ThemedText type="caption" style={styles.subtitle}>
          Có thể chọn nhiều mục
        </ThemedText>
      </View>

      <View style={styles.list}>
        {DEFAULT_PARENT_WISHES.map((wish) => {
          const checked = selectedWishes.includes(wish);
          return (
            <CheckboxRow
              key={wish}
              label={wish}
              checked={checked}
              onPress={() => onToggleWish(wish)}
            />
          );
        })}

        <TextInput
          accessibilityLabel="Mong muốn khác"
          value={otherWish}
          onChangeText={onChangeOtherWish}
          onFocus={() => setOtherFocused(true)}
          onBlur={() => setOtherFocused(false)}
          placeholder="Khác..."
          placeholderTextColor={Colors.light.textSecondary}
          multiline
          textAlignVertical="top"
          style={[styles.otherInput, otherFocused && styles.otherInputFocused]}
        />
      </View>
    </View>
  );
}

function CheckboxRow({
  label,
  checked,
  onPress,
}: {
  label: string;
  checked: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
        {checked ? (
          <AppIcon icon={<Check />} size={14} color={Colors.light.surface} />
        ) : null}
      </View>
      <ThemedText type="bodySmall" style={styles.rowLabel}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  header: {
    gap: 2,
  },
  title: {
    fontWeight: "600",
    color: Colors.light.text,
  },
  subtitle: {
    color: Colors.light.textSecondary,
  },
  list: {
    gap: 2,
  },
  row: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  rowPressed: {
    opacity: 0.72,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: radii.sm,
    borderWidth: 1.5,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxChecked: {
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.primary,
  },
  rowLabel: {
    flex: 1,
    color: Colors.light.text,
  },
  otherInput: {
    minHeight: 44,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.divider,
    fontFamily: fontFamilies.robotoRegular,
    fontSize: 14,
    color: Colors.light.text,
  },
  otherInputFocused: {
    borderBottomColor: Colors.light.primary,
    borderBottomWidth: 1.5,
  },
});
