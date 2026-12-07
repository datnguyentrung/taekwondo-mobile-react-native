import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { Colors, effects, radii } from "@/theme";

import { ThemedText } from "./ThemedText";

export type SegmentedControlOption<T extends string> = {
  value: T;
  label: string;
  badge?: number;
};

export type SegmentedControlProps<T extends string> = {
  options: readonly SegmentedControlOption<T>[];
  value: T;
  onChange: (value: T) => void;
  variant?: "surface" | "primary";
  accessibilityRole?: "button" | "tab";
  style?: StyleProp<ViewStyle>;
};

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  variant = "surface",
  accessibilityRole = "tab",
  style,
}: SegmentedControlProps<T>) {
  const primary = variant === "primary";
  const compact = options.length >= 4;

  return (
    <View
      accessibilityRole="tablist"
      style={[styles.root, primary ? styles.primaryRoot : null, style]}
    >
      {options.map((option) => {
        const selected = option.value === value;
        const showBadge = option.badge != null && option.badge > 0;
        const badgeText = showBadge
          ? option.badge! > 99
            ? "99+"
            : String(option.badge)
          : null;
        return (
          <Pressable
            key={option.value}
            accessibilityRole={accessibilityRole}
            accessibilityLabel={
              showBadge ? `${option.label}, ${option.badge}` : option.label
            }
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              styles.item,
              compact ? styles.compactItem : null,
              primary ? styles.primaryItem : null,
              selected
                ? primary
                  ? styles.primaryItemSelected
                  : styles.surfaceItemSelected
                : null,
              pressed ? styles.pressed : null,
            ]}
          >
            <ThemedText
              type="featureLabel"
              numberOfLines={1}
              style={[
                compact ? styles.compactLabel : null,
                primary ? styles.primaryText : styles.surfaceText,
                selected
                  ? primary
                    ? styles.primaryTextSelected
                    : styles.surfaceTextSelected
                  : null,
              ]}
            >
              {option.label}
            </ThemedText>
            {badgeText ? (
              <View style={styles.badge}>
                <ThemedText type="caption" style={styles.badgeText}>
                  {badgeText}
                </ThemedText>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    width: "100%",
    minHeight: 52,
    flexDirection: "row",
    gap: 4,
    padding: 4,
    borderRadius: radii.pill,
    backgroundColor: Colors.light.backgroundElement,
    ...effects.soft,
    marginVertical: 10,
  },
  primaryRoot: {
    gap: 8,
    padding: 0,
    backgroundColor: "transparent",
    shadowOpacity: 0,
    elevation: 0,
  },
  item: {
    flex: 1,
    minHeight: 36,
    flexDirection: "row",
    gap: 5,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    paddingHorizontal: 12,
  },
  compactItem: {
    paddingHorizontal: 6,
  },
  compactLabel: {
    fontSize: 13,
    lineHeight: 18,
  },
  badge: {
    minWidth: 18,
    height: 18,
    borderRadius: radii.pill,
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 5,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    color: Colors.light.surface,
    fontSize: 10,
    lineHeight: 14,
    fontVariant: ["tabular-nums"],
  },
  primaryItem: {
    minHeight: 44,
    backgroundColor: Colors.light.backgroundElement,
    paddingHorizontal: 14,
  },
  surfaceItemSelected: {
    backgroundColor: Colors.light.surface,
    ...effects.soft,
  },
  primaryItemSelected: {
    backgroundColor: Colors.light.primary,
  },
  surfaceText: {
    color: Colors.light.textSecondary,
  },
  surfaceTextSelected: {
    color: Colors.light.primary,
  },
  primaryText: {
    color: Colors.light.textSecondary,
  },
  primaryTextSelected: {
    color: Colors.light.surface,
  },
  pressed: {
    opacity: 0.75,
  },
});
