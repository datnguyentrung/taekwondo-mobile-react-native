import {
  StyleSheet,
  View,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { useColorScheme } from "@/shared/hooks/useColorScheme";
import { Colors, effects, radii } from "@/theme";

import { SkeletonBlock } from "./SkeletonBlock";

export interface SkeletonTableProps {
  rows?: number;
  columns?: number;
  showHeader?: boolean;
  columnWidths?: DimensionValue[];
  animated?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/**
 * Tabular skeleton matching header + hairline-divided data rows.
 */
export function SkeletonTable({
  rows = 5,
  columns = 3,
  showHeader = true,
  columnWidths,
  animated = true,
  style,
  accessibilityLabel = "Đang tải bảng dữ liệu",
}: SkeletonTableProps) {
  const colorScheme = useColorScheme() ?? "light";
  const palette = Colors[colorScheme];
  const safeRows = Math.max(1, rows);
  const safeColumns = Math.max(1, columns);

  const renderCells = (isHeader: boolean) =>
    Array.from({ length: safeColumns }, (_, colIndex) => {
      const explicitWidth = columnWidths?.[colIndex];
      return (
        <View
          key={colIndex}
          style={[
            styles.cell,
            explicitWidth ? { flex: 0, width: explicitWidth } : null,
          ]}
        >
          <SkeletonBlock
            width="100%"
            height={isHeader ? 12 : 14}
            borderRadius={radii.sm}
            animated={animated}
          />
        </View>
      );
    });

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.container,
        { backgroundColor: palette.surface },
        style,
      ]}
    >
      {showHeader ? (
        <View
          style={[
            styles.row,
            styles.headerRow,
            { backgroundColor: palette.backgroundElement },
          ]}
        >
          {renderCells(true)}
        </View>
      ) : null}

      {Array.from({ length: safeRows }, (_, rowIndex) => (
        <View
          key={rowIndex}
          style={[
            styles.row,
            rowIndex > 0 || showHeader
              ? {
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: palette.divider,
                }
              : null,
          ]}
        >
          {renderCells(false)}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    borderRadius: radii.lg,
    overflow: "hidden",
    ...effects.soft,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  headerRow: {
    paddingVertical: 10,
  },
  cell: {
    flex: 1,
    minWidth: 0,
  },
});
