import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useMemo, useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { usePermissions } from "@/features/authorization";
import {
  FAB_DRAG_DISTANCE,
  useFloatingActionButtonDrag,
} from "@/shared/hooks/useFloatingActionButtonDrag";
import { FloatingActionButton } from "@/shared/ui/FloatingActionButton";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, effects, radii } from "@/theme";

import {
  ChatbotRadialMenu,
  getVisibleChatbotRadialActions,
  resolveRadialSelection,
} from "./ChatbotRadialMenu";

const CHATBOT_AVATAR = require("../../../../assets/images/chibi/goat-4.gif");
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const LONG_PRESS_DURATION = 450;

export function ChatbotFab({
  onPress,
  onSelectAction,
  draggable = false,
}: {
  onPress?: () => void;
  onSelectAction?: (href: string) => void;
  draggable?: boolean;
}) {
  const {
    ref: dragRef,
    onLayout: onDragLayout,
    gesture: dragGesture,
    offset: dragOffset,
    animatedStyle: dragStyle,
  } = useFloatingActionButtonDrag(draggable);
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const menuDirection = useSharedValue(-1);
  const menuSide = useSharedValue(-1);
  const reducedMotion = useReducedMotion();
  const floatY = useSharedValue(0);
  const pressScale = useSharedValue(1);
  const openProgress = useSharedValue(0);
  const selectedIndex = useSharedValue(-1);
  const [menuOpen, setMenuOpen] = useState(false);
  const permissions = usePermissions();
  const radialActions = useMemo(
    () => getVisibleChatbotRadialActions(permissions),
    [permissions],
  );
  const radialActionCount = radialActions.length;

  useEffect(() => {
    if (reducedMotion) {
      floatY.set(0);
      return;
    }

    floatY.set(
      withRepeat(
        withTiming(-6, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
        -1,
        true,
      ),
    );
  }, [floatY, reducedMotion]);

  const containerAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: floatY.get() },
      { scale: pressScale.get() },
    ],
  }));

  const handlePress = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onPress?.();
  }, [onPress]);

  const handleOpenMenu = useCallback(() => {
    setMenuOpen(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  }, []);

  const handleCloseMenu = useCallback(() => {
    setMenuOpen(false);
  }, []);

  const handleSelectionTick = useCallback(() => {
    void Haptics.selectionAsync().catch(() => {});
  }, []);

  const handleCommitAction = useCallback(
    (index: number) => {
      setMenuOpen(false);
      const action = radialActions[index];
      if (!action) return;
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      if (onSelectAction) {
        onSelectAction(action.href);
      } else {
        onPress?.();
      }
    },
    [onPress, onSelectAction, radialActions],
  );

  const gesture = useMemo(() => {
    const tapGesture = Gesture.Tap()
      .maxDuration(LONG_PRESS_DURATION)
      .maxDistance(FAB_DRAG_DISTANCE)
      .onBegin(() => {
        pressScale.set(
          withTiming(0.95, {
            duration: 100,
            easing: EASE_OUT,
            reduceMotion: ReduceMotion.System,
          }),
        );
      })
      .onEnd((_event, success) => {
        if (success) {
          scheduleOnRN(handlePress);
        }
      })
      .onFinalize(() => {
        pressScale.set(
          withTiming(1, {
            duration: 140,
            easing: EASE_OUT,
            reduceMotion: ReduceMotion.System,
          }),
        );
      });

    const holdPanGesture = Gesture.Pan()
      .activateAfterLongPress(LONG_PRESS_DURATION)
      .maxPointers(1)
      .onStart(() => {
        const centerY = height * 0.86 - 42 + dragOffset.get().y;
        menuDirection.set(centerY - 244 < insets.top ? 1 : -1);
        const centerX = width - 16 - 42 + dragOffset.get().x;
        menuSide.set(centerX < width / 2 ? 1 : -1);
        selectedIndex.set(-1);
        pressScale.set(
          withSpring(1.06, {
            duration: 240,
            dampingRatio: 0.85,
            reduceMotion: ReduceMotion.System,
          }),
        );
        openProgress.set(
          withSpring(1, {
            duration: 300,
            dampingRatio: 0.82,
            reduceMotion: ReduceMotion.System,
          }),
        );
        scheduleOnRN(handleOpenMenu);
      })
      .onUpdate((event) => {
        const nextIndex = resolveRadialSelection(
          event.translationX * -menuSide.get(),
          event.translationY * -menuDirection.get(),
          radialActionCount,
        );
        if (nextIndex !== selectedIndex.get()) {
          selectedIndex.set(nextIndex);
          if (nextIndex >= 0) {
            scheduleOnRN(handleSelectionTick);
          }
        }
      })
      .onEnd(() => {
        const finalIndex = selectedIndex.get();
        selectedIndex.set(-1);
        pressScale.set(
          withTiming(1, {
            duration: 160,
            easing: EASE_OUT,
            reduceMotion: ReduceMotion.System,
          }),
        );
        openProgress.set(
          withTiming(0, {
            duration: 180,
            easing: EASE_OUT,
            reduceMotion: ReduceMotion.System,
          }),
        );
        if (finalIndex >= 0) {
          scheduleOnRN(handleCommitAction, finalIndex);
        } else {
          scheduleOnRN(handleCloseMenu);
        }
      })
      .onFinalize(() => {
        selectedIndex.set(-1);
        pressScale.set(
          withTiming(1, {
            duration: 160,
            easing: EASE_OUT,
            reduceMotion: ReduceMotion.System,
          }),
        );
        openProgress.set(
          withTiming(0, {
            duration: 180,
            easing: EASE_OUT,
            reduceMotion: ReduceMotion.System,
          }),
        );
        scheduleOnRN(handleCloseMenu);
      });

    return Gesture.Race(dragGesture, holdPanGesture, tapGesture);
  }, [
    dragGesture,
    dragOffset,
    height,
    width,
    insets.top,
    menuDirection,
    menuSide,
    handleCloseMenu,
    handleCommitAction,
    handleOpenMenu,
    handlePress,
    handleSelectionTick,
    openProgress,
    pressScale,
    radialActionCount,
    selectedIndex,
  ]);

  return (
    <>
      <ChatbotRadialMenu
        actions={radialActions}
        openProgress={openProgress}
        selectedIndex={selectedIndex}
        isOpen={menuOpen}
        dragOffset={dragOffset}
        direction={menuDirection}
        side={menuSide}
      />
      <GestureDetector gesture={gesture}>
        <Animated.View
          ref={dragRef} onLayout={onDragLayout}
          accessibilityRole="button"
          accessibilityLabel="Trợ lý ảo"
          accessibilityHint={
            draggable
              ? "Nhấn để mở hỗ trợ, kéo để di chuyển, hoặc nhấn giữ để chọn nhanh"
              : "Nhấn để mở hỗ trợ, hoặc nhấn giữ và kéo để chọn nhanh"
          }
          accessibilityActions={[{ name: "activate" }]}
          onAccessibilityAction={() => handlePress()}
          testID="tabs-chatbot-fab"
          style={[styles.wrapper, dragStyle]}
        >
          <Animated.View
            pointerEvents="none"
            style={[styles.fabContent, containerAnimatedStyle]}
          >
            <FloatingActionButton
              imageSource={CHATBOT_AVATAR}
              imageSize={80}
              accessibilityLabel="Trợ lý ảo"
              onPress={handlePress}
              style={styles.fab}
            />
            <View pointerEvents="none" style={styles.sparkleBadge}>
              <ThemedText type="caption" style={styles.sparkleText}>
                AI
              </ThemedText>
            </View>
          </Animated.View>
        </Animated.View>
      </GestureDetector>
    </>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    bottom: "14%",
    right: 16,
    width: 84,
    height: 84,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 20,
    elevation: 20,
  },
  fabContent: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  fab: {
    position: "relative",
    right: 0,
    bottom: 0,
    width: 80,
    height: 80,
    paddingHorizontal: 0,
    backgroundColor: "transparent",
    shadowOpacity: 0,
    elevation: 0,
  },
  sparkleBadge: {
    position: "absolute",
    top: 1,
    right: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.pill,
    backgroundColor: Colors.light.primary,
    borderWidth: 1.5,
    borderColor: Colors.light.surface,
    ...effects.soft,
  },
  sparkleText: {
    color: Colors.light.surface,
    fontSize: 10,
    lineHeight: 12,
    fontWeight: "800",
  },
});
