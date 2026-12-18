import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, radii } from "@/theme";

type ComposerSectionProps = {
  index?: string;
  title: string;
  children: ReactNode;
  errorText?: string | null;
};

/** Numbered section ("01 Phạm vi gửi") used by the composer form. */
export function ComposerSection({
  index,
  title,
  children,
  errorText,
}: ComposerSectionProps) {
  return (
    <View style={styles.section}>
      <View style={styles.header}>
        {index ? (
          <View style={styles.badge}>
            <ThemedText type="caption" style={styles.badgeText}>
              {index}
            </ThemedText>
          </View>
        ) : null}
        <ThemedText type="featureLabel" accessibilityRole="header">
          {title}
        </ThemedText>
      </View>
      {children}
      {errorText ? (
        <ThemedText
          type="bodySmall"
          style={styles.error}
          accessibilityLiveRegion="polite"
        >
          {errorText}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  header: { flexDirection: "row", alignItems: "center", gap: 8 },
  badge: {
    minWidth: 28,
    height: 24,
    paddingHorizontal: 6,
    borderRadius: radii.sm,
    backgroundColor: Colors.light.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { color: Colors.light.primary },
  error: { color: Colors.light.error },
});
