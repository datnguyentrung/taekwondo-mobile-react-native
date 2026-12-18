import { useCallback, useState } from "react";
import {
  StyleSheet,
  View,
  type DimensionValue,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, { interpolate, useAnimatedStyle } from "react-native-reanimated";

import { useColorScheme } from "@/shared/hooks/useColorScheme";
import { Colors, hexToRgba, radii } from "@/theme";

import { useShimmerProgress } from "./useShimmerAnimation";

export interface SkeletonBlockProps {
  width?: DimensionValue;
  height?: DimensionValue;
  borderRadius?: number;
  animated?: boolean;
  style?: StyleProp<ViewStyle>;
}

const DEFAULT_SWEEP_WIDTH = 280;

/**
 * Foundational rectangular skeleton placeholder with a gentle, Reduce-Motion-aware
 * shimmer sweep running on the UI thread.
 */
export function SkeletonBlock({
  width = "100%",
  height = 16,
  borderRadius = radii.md,
  animated = true,
  style,
}: SkeletonBlockProps) {
  const colorScheme = useColorScheme() ?? "light";
  const [containerWidth, setContainerWidth] = useState(DEFAULT_SWEEP_WIDTH);
  const { progress, reducedMotion } = useShimmerProgress(animated);

  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width;
    if (nextWidth > 0) {
      setContainerWidth(nextWidth);
    }
  }, []);

  const showShimmer = animated && !reducedMotion;

  const shimmerStyle = useAnimatedStyle(() => {
    const travel = containerWidth * 1.6;
    const translateX = -containerWidth * 0.8 + progress.value * travel;
    const opacity = interpolate(
      progress.value,
      [0, 0.25, 0.5, 0.75, 1],
      [0.2, 0.85, 1, 0.85, 0.2],
    );
    return {
      opacity,
      transform: [{ translateX }],
    };
  }, [containerWidth, progress]);

  const baseColor =
    colorScheme === "dark"
      ? Colors.dark.backgroundSelected
      : Colors.light.backgroundSelected;

  const highlightColor =
    colorScheme === "dark"
      ? hexToRgba(Colors.dark.text, 0.14)
      : hexToRgba(Colors.light.surface, 0.85);

  return (
    <View
      onLayout={handleLayout}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.base,
        {
          width,
          height,
          borderRadius,
          backgroundColor: baseColor,
        },
        style,
      ]}
    >
      {showShimmer ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.shimmerBand,
            {
              width: Math.max(containerWidth * 0.55, 64),
              backgroundColor: highlightColor,
            },
            shimmerStyle,
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    overflow: "hidden",
  },
  shimmerBand: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    opacity: 0.9,
  },
});
