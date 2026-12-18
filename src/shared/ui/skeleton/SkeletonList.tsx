import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { SkeletonCard } from "./SkeletonCard";

export interface SkeletonListProps {
  count?: number;
  gap?: number;
  renderItem?: (index: number) => ReactNode;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/**
 * Vertical list of skeleton items with consistent spacing and single progressbar announcement.
 */
export function SkeletonList({
  count = 4,
  gap = 16,
  renderItem,
  style,
  accessibilityLabel = "Đang tải danh sách",
}: SkeletonListProps) {
  const safeCount = Math.max(1, count);

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      style={[styles.list, { gap }, style]}
    >
      {Array.from({ length: safeCount }, (_, index) => (
        <View key={index}>
          {renderItem ? renderItem(index) : <SkeletonCard />}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    width: "100%",
  },
});
