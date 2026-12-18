import { StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from "react-native";

import { radii } from "@/theme";

import { SkeletonBlock } from "./SkeletonBlock";

export interface SkeletonTextProps {
  lines?: number;
  lineHeight?: number;
  gap?: number;
  width?: DimensionValue;
  lastLineWidth?: DimensionValue;
  borderRadius?: number;
  animated?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Multi-line text placeholder that mirrors typography line heights and trailing line width.
 */
export function SkeletonText({
  lines = 1,
  lineHeight = 14,
  gap = 8,
  width = "100%",
  lastLineWidth = "68%",
  borderRadius = radii.sm,
  animated = true,
  style,
}: SkeletonTextProps) {
  const safeLines = Math.max(1, lines);

  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.container, { gap }, style]}
    >
      {Array.from({ length: safeLines }, (_, index) => {
        const isLast = index === safeLines - 1;
        const resolvedWidth =
          safeLines === 1 ? width : isLast ? lastLineWidth : width;

        return (
          <SkeletonBlock
            key={index}
            width={resolvedWidth}
            height={lineHeight}
            borderRadius={borderRadius}
            animated={animated}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
  },
});
