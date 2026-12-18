import { StyleSheet, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors } from "@/theme";

import { formatPercent } from "../domain/announcementFormat";

type ReadDonutProps = {
  read: number;
  unread: number;
  size?: number;
  strokeWidth?: number;
};

/** Inbox read ratio. Unit is inbox rows (recipient + context), not accounts. */
export function ReadDonut({
  read,
  unread,
  size = 120,
  strokeWidth = 14,
}: ReadDonutProps) {
  const total = read + unread;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = total > 0 ? Math.min(1, Math.max(0, read / total)) : 0;
  const readLength = circumference * ratio;
  const center = size / 2;

  return (
    <View
      style={[styles.wrap, { width: size, height: size }]}
      accessible
      accessibilityLabel={`Đã đọc ${read} trên ${total} dòng thông báo`}
      testID="announcement-read-donut"
    >
      <Svg width={size} height={size}>
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={Colors.light.backgroundSelected}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {readLength > 0 ? (
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={Colors.light.primary}
            strokeWidth={strokeWidth}
            fill="none"
            strokeLinecap="butt"
            strokeDasharray={`${readLength} ${circumference - readLength}`}
            rotation={-90}
            origin={`${center}, ${center}`}
          />
        ) : null}
      </Svg>
      <View style={styles.label} pointerEvents="none">
        <ThemedText type="heading">
          {formatPercent(total > 0 ? (read / total) * 100 : 0)}
        </ThemedText>
        <ThemedText type="caption" themeColor="textSecondary">
          đã đọc
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", justifyContent: "center" },
  label: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
});
