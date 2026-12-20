import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  StyleSheet,
  View,
  type ImageSourcePropType,
  type ImageStyle,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import Animated, {
  Easing,
  interpolate,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import { useIsReadOnly, useNetworkBlocked } from "@/infrastructure/query/connectivity";
import { useFloatingActionButtonDrag } from "@/shared/hooks/useFloatingActionButtonDrag";
import { AppIcon } from "@/shared/ui/AppIcon";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, activeEffect, effects, hexToRgba, radii } from "@/theme";
import type { AppIconElement } from "@/theme/icons";

export type FloatingActionMenuItem = {
  id: string;
  label: string;
  icon: AppIconElement;
  onPress: () => void;
  destructive?: boolean;
  /** The action writes to the server; disabled while offline/read-only. */
  requiresNetwork?: boolean;
};

export type FloatingActionButtonProps = {
  icon?: AppIconElement;
  imageSource?: ImageSourcePropType;
  imageSize?: number;
  imageStyle?: StyleProp<ImageStyle>;
  label?: string;
  accessibilityLabel: string;
  onPress?: () => void;
  /** The press writes to the server; disabled while offline/read-only. */
  requiresNetwork?: boolean;
  actions?: readonly FloatingActionMenuItem[];
  closeAccessibilityLabel?: string;
  /** Allow touch-and-drag repositioning. Defaults to fixed placement. */
  draggable?: boolean;
  bottomOffset?: number;
  testID?: string;
  style?: StyleProp<ViewStyle>;
};

const CIRCLE_SIZE = 52;
const ITEM_STEP = 64;
const LONG_PRESS_DURATION = 400;
const BACKDROP_COLOR = "rgba(18, 20, 26, 0.56)";
const PILL_BORDER_DEFAULT = "rgba(255, 255, 255, 0.9)";
const PILL_BG_ACTIVE = "#FFF5F5";

function resolveStackIndex(dx: number, dy: number, count: number): number {
  "worklet";
  if (Math.hypot(dx, dy) < 20 || dy > -20 || dx > 64) {
    return -1;
  }
  const offsetFromBottom = Math.abs(dy) - 48;
  if (offsetFromBottom < 0) return count - 1;
  const fromBottom = Math.floor(offsetFromBottom / ITEM_STEP);
  const index = count - 1 - fromBottom;
  return Math.max(0, Math.min(count - 1, index));
}

export function FloatingActionButton(props: FloatingActionButtonProps) {
  if (props.actions && props.actions.length > 0) {
    return (
      <SpeedDialFloatingActionButton
        {...props}
        actions={props.actions}
      />
    );
  }
  return <SingleFloatingActionButton {...props} />;
}

function SingleFloatingActionButton({
  icon,
  imageSource,
  imageSize = 32,
  imageStyle,
  label,
  accessibilityLabel,
  onPress,
  requiresNetwork = false,
  draggable = false,
  bottomOffset = 24,
  testID,
  style,
}: FloatingActionButtonProps) {
  const isIconOnly = !label;
  const {
    ref: dragRef,
    onLayout: onDragLayout,
    gesture: dragGesture,
    animatedStyle: dragStyle,
  } = useFloatingActionButtonDrag(draggable);
  const [pressed, setPressed] = useState(false);
  const offlineBlocked = useNetworkBlocked(requiresNetwork);

  const content = (
    <AnimatedPressable
      ref={dragRef}
      onLayout={onDragLayout}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      accessibilityState={{ disabled: offlineBlocked }}
      disabled={offlineBlocked}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[
        styles.button,
        { bottom: bottomOffset },
        isIconOnly ? styles.iconOnly : null,
        activeEffect(pressed, draggable ? "pressed" : "pressedScale"),
        style,
        draggable ? dragStyle : null,
      ]}
    >
      {imageSource ? (
        <Image
          source={imageSource}
          style={[{ width: imageSize, height: imageSize }, imageStyle]}
          resizeMode="contain"
        />
      ) : icon ? (
        <AppIcon icon={icon} size={20} color={Colors.light.surface} />
      ) : null}
      {label ? (
        <ThemedText type="bodySmall" style={styles.label}>
          {label}
        </ThemedText>
      ) : null}
    </AnimatedPressable>
  );
  return draggable ? (
    <GestureDetector gesture={dragGesture}>{content}</GestureDetector>
  ) : (
    content
  );
}

function SpeedDialFloatingActionButton({
  icon,
  imageSource,
  imageSize = 32,
  imageStyle,
  label,
  accessibilityLabel,
  closeAccessibilityLabel = "Đóng menu thao tác",
  actions,
  bottomOffset = 24,
  testID,
  style,
}: FloatingActionButtonProps & { actions: readonly FloatingActionMenuItem[] }) {
  const isIconOnly = !label;
  const reducedMotion = useReducedMotion();
  const pressScale = useSharedValue(1);
  const openProgress = useSharedValue(0);
  const selectedIndex = useSharedValue(-1);
  const readOnly = useIsReadOnly();
  const [menuOpen, setMenuOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);

  useEffect(() => {
    if (!menuOpen) {
      setHighlightedIdx(-1);
      openProgress.set(0);
      return;
    }
    if (reducedMotion) {
      openProgress.set(1);
      return;
    }
    openProgress.set(0);
    openProgress.set(
      withSpring(1, {
        duration: 300,
        dampingRatio: 0.82,
        reduceMotion: ReduceMotion.System,
      }),
    );
  }, [menuOpen, openProgress, reducedMotion]);

  const openMenu = useCallback(() => {
    setMenuOpen(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  }, []);

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    setHighlightedIdx(-1);
  }, []);

  const triggerTick = useCallback((idx: number) => {
    setHighlightedIdx(idx);
    if (idx >= 0) {
      void Haptics.selectionAsync().catch(() => {});
    }
  }, []);

  const commitIndex = useCallback(
    (idx: number) => {
      setMenuOpen(false);
      setHighlightedIdx(-1);
      const item = actions[idx];
      if (!item) return;
      if (item.requiresNetwork && readOnly) return;
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      item.onPress();
    },
    [actions, readOnly],
  );

  const actionsCount = actions.length;
  const gesture = useMemo(() => {
    const { scheduleOnRN } =
      require("react-native-worklets") as typeof import("react-native-worklets");
    const easeOut = Easing.bezier(0.23, 1, 0.32, 1);

    const tapGesture = Gesture.Tap()
      .maxDuration(LONG_PRESS_DURATION)
      .onBegin(() => {
        pressScale.set(
          withTiming(0.95, {
            duration: 100,
            easing: easeOut,
            reduceMotion: ReduceMotion.System,
          }),
        );
      })
      .onEnd((_event, success) => {
        if (success) {
          scheduleOnRN(openMenu);
        }
      })
      .onFinalize(() => {
        pressScale.set(
          withTiming(1, {
            duration: 140,
            easing: easeOut,
            reduceMotion: ReduceMotion.System,
          }),
        );
      });

    const holdPanGesture = Gesture.Pan()
      .activateAfterLongPress(LONG_PRESS_DURATION)
      .maxPointers(1)
      .onStart(() => {
        selectedIndex.set(-1);
        pressScale.set(
          withSpring(1.06, {
            duration: 240,
            dampingRatio: 0.85,
            reduceMotion: ReduceMotion.System,
          }),
        );
        scheduleOnRN(openMenu);
      })
      .onUpdate((event) => {
        const nextIdx = resolveStackIndex(
          event.translationX,
          event.translationY,
          actionsCount,
        );
        if (nextIdx !== selectedIndex.get()) {
          selectedIndex.set(nextIdx);
          scheduleOnRN(triggerTick, nextIdx);
        }
      })
      .onEnd(() => {
        const idx = selectedIndex.get();
        if (idx >= 0) {
          scheduleOnRN(commitIndex, idx);
        }
      })
      .onFinalize(() => {
        selectedIndex.set(-1);
        pressScale.set(
          withTiming(1, {
            duration: reducedMotion ? 0 : 180,
            easing: easeOut,
            reduceMotion: ReduceMotion.System,
          }),
        );
      });

    return Gesture.Race(tapGesture, holdPanGesture);
  }, [
    actionsCount,
    commitIndex,
    openMenu,
    pressScale,
    reducedMotion,
    selectedIndex,
    triggerTick,
  ]);

  const fabAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.get() }],
  }));

  const backdropAnimatedStyle = useAnimatedStyle(() => ({
    opacity: openProgress.get(),
  }));

  return (
    <>
      <Modal
        visible={menuOpen}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={closeMenu}
      >
        <GestureHandlerRootView style={[styles.modalRoot, { paddingBottom: bottomOffset + 68 }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={closeAccessibilityLabel}
            onPress={closeMenu}
            style={StyleSheet.absoluteFill}
          >
            <Animated.View
              pointerEvents="none"
              style={[styles.backdrop, backdropAnimatedStyle]}
            />
          </Pressable>

          <View style={styles.menuStack} pointerEvents="box-none">
            {actions.map((item, idx) => (
              <SpeedDialActionRow
                key={item.id}
                item={item}
                index={idx}
                totalCount={actions.length}
                openProgress={openProgress}
                isHighlighted={highlightedIdx === idx}
                reducedMotion={Boolean(reducedMotion)}
                disabled={Boolean(item.requiresNetwork) && readOnly}
                onPress={() => commitIndex(idx)}
              />
            ))}
          </View>
        </GestureHandlerRootView>
      </Modal>

      <GestureDetector gesture={gesture}>
        <Animated.View
          style={[styles.fabSlot, { bottom: bottomOffset }, fabAnimatedStyle]}
          pointerEvents="box-only"
        >
          <View
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            testID={testID}
            style={[
              styles.button,
              styles.buttonInline,
              isIconOnly ? styles.iconOnly : null,
              style,
            ]}
          >
            {imageSource ? (
              <Image
                source={imageSource}
                style={[{ width: imageSize, height: imageSize }, imageStyle]}
                resizeMode="contain"
              />
            ) : icon ? (
              <AppIcon icon={icon} size={20} color={Colors.light.surface} />
            ) : null}
            {label ? (
              <ThemedText type="bodySmall" style={styles.label}>
                {label}
              </ThemedText>
            ) : null}
          </View>
        </Animated.View>
      </GestureDetector>
    </>
  );
}

function SpeedDialActionRow({
  item,
  index,
  totalCount,
  openProgress,
  isHighlighted,
  reducedMotion,
  disabled,
  onPress,
}: {
  item: FloatingActionMenuItem;
  index: number;
  totalCount: number;
  openProgress: SharedValue<number>;
  isHighlighted: boolean;
  reducedMotion: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const accentColor = item.destructive
    ? Colors.light.error
    : Colors.light.primary;
  const labelColor = item.destructive
    ? Colors.light.error
    : Colors.light.text;

  const rowAnimatedStyle = useAnimatedStyle(() => {
    const p = openProgress.get();
    const staggerOrder = totalCount - 1 - index;
    const staggerStep =
      totalCount > 1 ? Math.min(0.08, 0.45 / (totalCount - 1)) : 0;
    const staggerStart = staggerOrder * staggerStep;
    const localProgress = Math.min(
      1,
      Math.max(0, (p - staggerStart) / (1 - staggerStart)),
    );
    const ty = reducedMotion ? 0 : interpolate(localProgress, [0, 1], [18, 0]);
    const baseScale = reducedMotion
      ? 1
      : interpolate(localProgress, [0, 1], [0.9, 1]);
    const selectionScale = isHighlighted ? 1.06 : 1;

    return {
      opacity: localProgress,
      transform: [{ translateY: ty }, { scale: baseScale * selectionScale }],
    };
  });

  return (
    <Animated.View style={rowAnimatedStyle}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={item.label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.actionRow,
          disabled ? { opacity: 0.5 } : null,
          activeEffect(pressed, "pressedScale"),
        ]}
      >
        <View
          style={[
            styles.pillCard,
            isHighlighted
              ? {
                  backgroundColor: PILL_BG_ACTIVE,
                  borderColor: hexToRgba(accentColor, 0.35),
                }
              : null,
          ]}
        >
          <ThemedText
            type="featureLabel"
            style={[styles.pillTitle, { color: labelColor }]}
            numberOfLines={1}
          >
            {item.label}
          </ThemedText>
        </View>

        <View style={styles.circleWrapper}>
          {isHighlighted ? (
            <View
              style={[
                styles.circleGlow,
                { backgroundColor: hexToRgba(accentColor, 0.22) },
              ]}
            />
          ) : null}
          <View
            style={[
              styles.iconCircle,
              {
                borderColor: isHighlighted
                  ? accentColor
                  : hexToRgba(accentColor, 0.22),
                borderWidth: isHighlighted ? 2.5 : 1.5,
              },
            ]}
          >
            <AppIcon icon={item.icon} size={22} color={accentColor} />
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const styles = StyleSheet.create({
  fabSlot: {
    position: "absolute",
    right: 16,
    bottom: 24,
    zIndex: 50,
  },
  button: {
    position: "absolute",
    right: 16,
    bottom: 24,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 18,
    borderRadius: radii.pill,
    backgroundColor: Colors.light.primary,
    ...effects.floating,
  },
  buttonInline: {
    position: "relative",
    right: 0,
    bottom: 0,
  },
  iconOnly: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    paddingHorizontal: 0,
  },
  image: {
    width: 32,
    height: 32,
  },
  label: {
    color: Colors.light.surface,
    fontWeight: "700",
  },
  modalRoot: {
    flex: 1,
    justifyContent: "flex-end",
    alignItems: "flex-end",
    paddingRight: 16,
    paddingLeft: 16,
    paddingBottom: 92,
  },
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: BACKDROP_COLOR,
  },
  menuStack: {
    alignItems: "flex-end",
    gap: 12,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 12,
  },
  pillCard: {
    flexShrink: 1,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: PILL_BORDER_DEFAULT,
    backgroundColor: Colors.light.surface,
    ...effects.card,
  },
  pillTitle: {
    color: Colors.light.text,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "700",
  },
  circleWrapper: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  circleGlow: {
    position: "absolute",
    width: CIRCLE_SIZE + 14,
    height: CIRCLE_SIZE + 14,
    borderRadius: radii.pill,
  },
  iconCircle: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: radii.pill,
    backgroundColor: Colors.light.surface,
    alignItems: "center",
    justifyContent: "center",
    ...effects.floating,
  },
});
