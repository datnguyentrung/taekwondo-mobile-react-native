import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { useColorScheme } from "@/shared/hooks/useColorScheme";
import { Colors, effects, radii } from "@/theme";

import { SkeletonAvatar } from "./SkeletonAvatar";
import { SkeletonText } from "./SkeletonText";

export interface SkeletonCardProps {
  children?: ReactNode;
  padding?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Surface card shell for screen-specific skeleton layouts.
 * Falls back to a compact avatar + two-line layout when no children are provided.
 */
export function SkeletonCard({
  children,
  padding = 16,
  borderRadius = radii.xl,
  style,
}: SkeletonCardProps) {
  const colorScheme = useColorScheme() ?? "light";
  const surfaceColor =
    colorScheme === "dark" ? Colors.dark.surface : Colors.light.surface;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: surfaceColor,
          padding,
          borderRadius,
        },
        style,
      ]}
    >
      {children ?? (
        <View style={styles.defaultRow}>
          <SkeletonAvatar size={44} />
          <View style={styles.defaultContent}>
            <SkeletonText lines={2} lineHeight={14} gap={8} lastLineWidth="58%" />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    ...effects.soft,
    overflow: "hidden",
  },
  defaultRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  defaultContent: {
    flex: 1,
    minWidth: 0,
  },
});
