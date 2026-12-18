import type { StyleProp, ViewStyle } from "react-native";

import { radii } from "@/theme";

import { SkeletonBlock } from "./SkeletonBlock";

export interface SkeletonAvatarProps {
  size?: number;
  shape?: "circle" | "rounded";
  borderRadius?: number;
  animated?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Circular or rounded-square avatar/icon-box placeholder.
 */
export function SkeletonAvatar({
  size = 48,
  shape = "circle",
  borderRadius,
  animated = true,
  style,
}: SkeletonAvatarProps) {
  const resolvedRadius =
    borderRadius ?? (shape === "circle" ? size / 2 : radii.lg);

  return (
    <SkeletonBlock
      width={size}
      height={size}
      borderRadius={resolvedRadius}
      animated={animated}
      style={style}
    />
  );
}
