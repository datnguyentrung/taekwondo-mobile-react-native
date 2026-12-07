import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { Colors, colorPrimitives, hexToRgba, radii } from "@/theme";

import { ThemedText } from "./ThemedText";

export type StatusBadgeTone = "primary" | "neutral" | "success" | "warning";

export type StatusBadgeProps = {
  label: string;
  tone?: StatusBadgeTone;
  showDot?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function StatusBadge({
  label,
  tone = "primary",
  showDot = false,
  style,
}: StatusBadgeProps) {
  const rootToneStyle =
    tone === "success"
      ? styles.successRoot
      : tone === "warning"
        ? styles.warningRoot
        : tone === "neutral"
          ? styles.neutralRoot
          : styles.primaryRoot;
  const textToneStyle =
    tone === "success"
      ? styles.successText
      : tone === "warning"
        ? styles.warningText
        : tone === "neutral"
          ? styles.neutralText
          : styles.primaryText;

  return (
    <View style={[styles.root, rootToneStyle, style]}>
      {showDot ? (
        <View
          style={[
            styles.dot,
            tone === "success"
              ? styles.successDot
              : tone === "warning"
                ? styles.warningDot
                : tone === "neutral"
                  ? styles.neutralDot
                  : styles.primaryDot,
          ]}
        />
      ) : null}
      <ThemedText
        type="featureLabel"
        style={[styles.text, textToneStyle]}
        numberOfLines={1}
      >
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    minHeight: 30,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: radii.pill,
  },
  primaryRoot: {
    borderColor: hexToRgba(Colors.light.primary, 0.2),
    backgroundColor: hexToRgba(Colors.light.primary, 0.08),
  },
  neutralRoot: {
    borderColor: Colors.light.divider,
    backgroundColor: hexToRgba(Colors.light.divider, 0.24),
  },
  successRoot: {
    borderColor: colorPrimitives.green[200],
    backgroundColor: Colors.light.successSoft,
  },
  warningRoot: {
    borderColor: hexToRgba(Colors.light.warning, 0.25),
    backgroundColor: Colors.light.warningSoft,
  },
  primaryDot: {
    backgroundColor: Colors.light.primary,
  },
  neutralDot: {
    backgroundColor: Colors.light.textSecondary,
  },
  successDot: {
    backgroundColor: Colors.light.success,
  },
  warningDot: {
    backgroundColor: Colors.light.warning,
  },
  text: {
    textAlign: "center",
  },
  primaryText: {
    color: Colors.light.primary,
  },
  neutralText: {
    color: Colors.light.textSecondary,
  },
  successText: {
    color: colorPrimitives.green[700],
  },
  warningText: {
    color: colorPrimitives.amber[700],
  },
});
