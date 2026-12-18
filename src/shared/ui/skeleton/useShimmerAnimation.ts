import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";
import {
  cancelAnimation,
  Easing,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

const SHIMMER_DURATION_MS = 1250;

/**
 * Tracks OS Reduce Motion preference using Reanimated and AccessibilityInfo.
 */
export function useSkeletonReducedMotion(): boolean {
  const reanimatedReducedMotion = useReducedMotion();
  const [a11yReducedMotion, setA11yReducedMotion] = useState(false);

  useEffect(() => {
    let mounted = true;
    if (typeof AccessibilityInfo?.isReduceMotionEnabled !== "function") {
      return undefined;
    }

    void AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) {
          setA11yReducedMotion(Boolean(enabled));
        }
      })
      .catch(() => undefined);

    const subscription = AccessibilityInfo.addEventListener?.(
      "reduceMotionChanged",
      (enabled) => {
        if (mounted) {
          setA11yReducedMotion(Boolean(enabled));
        }
      },
    );

    return () => {
      mounted = false;
      subscription?.remove?.();
    };
  }, []);

  return reanimatedReducedMotion || a11yReducedMotion;
}

/**
 * Drives a single lightweight 0 -> 1 shimmer progress shared value on the UI thread.
 * Stops and resets immediately when Reduce Motion is enabled or animation is disabled.
 */
export function useShimmerProgress(enabled: boolean): {
  progress: SharedValue<number>;
  reducedMotion: boolean;
} {
  const reducedMotion = useSkeletonReducedMotion();
  const progress = useSharedValue(0);
  const shouldAnimate = enabled && !reducedMotion;

  useEffect(() => {
    if (!shouldAnimate) {
      cancelAnimation(progress);
      progress.set(0);
      return;
    }

    progress.set(0);
    progress.set(
      withRepeat(
        withTiming(1, {
          duration: SHIMMER_DURATION_MS,
          easing: Easing.inOut(Easing.ease),
        }),
        -1,
        false,
      ),
    );

    return () => {
      cancelAnimation(progress);
    };
  }, [progress, shouldAnimate]);

  return { progress, reducedMotion };
}
