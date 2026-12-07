import { useCallback, useEffect, useMemo } from "react";
import { View, useWindowDimensions } from "react-native";
import { Gesture } from "react-native-gesture-handler";
import {
  measure,
  cancelAnimation,
  Easing,
  ReduceMotion,
  withTiming,
  useAnimatedRef,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export const FAB_DRAG_DISTANCE = 8;

/** Shared drag behavior for a FAB and for shells that compose their own gestures. */
export function useFloatingActionButtonDrag(draggable: boolean) {
  const ref = useAnimatedRef<View>();
  const { width, height } = useWindowDimensions();
  const { top, right, bottom, left } = useSafeAreaInsets();
  const offset = useSharedValue({ x: 0, y: 0 });
  const origin = useSharedValue({ x: 0, y: 0 });
  const dragging = useSharedValue(false);
  const side = useSharedValue(1);
  const bounds = useSharedValue({ minX: 0, maxX: 0, minY: 0, maxY: 0 });

  useEffect(() => {
    // Return to the layout anchor when disabled or the available screen changes.
    offset.set({ x: 0, y: 0 });
  }, [draggable, offset]);

  const gesture = useMemo(() => Gesture.Pan()
    .enabled(draggable)
    .minDistance(FAB_DRAG_DISTANCE)
    .maxPointers(1)
    // Gesture callbacks execute on touch, outside React render.
    // eslint-disable-next-line react-hooks/refs
    .onBegin(() => {
      cancelAnimation(offset);
      dragging.set(false);
      const frame = measure(ref);
      const current = offset.get();
      origin.set(current);
      if (!frame) {
        bounds.set({
          minX: current.x,
          maxX: current.x,
          minY: current.y,
          maxY: current.y,
        });
        return;
      }
      const baseX = frame.pageX - current.x;
      const baseY = frame.pageY - current.y;
      bounds.set({
        minX: left + 16 - baseX,
        maxX: Math.max(left + 16, width - right - frame.width - 16) - baseX,
        minY: top + 8 - baseY,
        maxY: Math.max(top + 8, height - bottom - frame.height - 8) - baseY,
      });
    })
    .onUpdate((event) => {
      dragging.set(true);
      const limits = bounds.get();
      const start = origin.get();
      offset.set({
        x: Math.min(limits.maxX, Math.max(limits.minX, start.x + event.translationX)),
        y: Math.min(limits.maxY, Math.max(limits.minY, start.y + event.translationY)),
      });
    })
    .onFinalize(() => {
      if (!dragging.get()) return;
      dragging.set(false);
      const current = offset.get();
      const limits = bounds.get();
      const middle = (limits.minX + limits.maxX) / 2;
      const nextSide = current.x === middle ? side.get() : current.x < middle ? -1 : 1;
      side.set(nextSide);
      offset.set(withTiming({ x: nextSide < 0 ? limits.minX : limits.maxX, y: current.y }, {
        duration: 180,
        easing: Easing.out(Easing.cubic),
        reduceMotion: ReduceMotion.System,
      }));
    }), [dragging, side, draggable, ref, offset, origin, bounds, width, height, top, right, bottom, left]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: offset.get().x }, { translateY: offset.get().y }],
  }));

  const onLayout = useCallback(() => {
    if (!draggable) return;
    ref.current?.measureInWindow((x, y, frameWidth, frameHeight) => {
      cancelAnimation(offset);
      const current = offset.get();
      const previous = bounds.get();
      const ratio = previous.maxY > previous.minY
        ? (current.y - previous.minY) / (previous.maxY - previous.minY) : 1;
      const next = {
        minX: left + 16 - x + current.x,
        maxX: Math.max(left + 16, width - right - frameWidth - 16) - x + current.x,
        minY: top + 8 - y + current.y,
        maxY: Math.max(top + 8, height - bottom - frameHeight - 8) - y + current.y,
      };
      bounds.set(next);
      offset.set({
        x: side.get() < 0 ? next.minX : next.maxX,
        y: previous.maxY > previous.minY
          ? next.minY + Math.min(1, Math.max(0, ratio)) * (next.maxY - next.minY)
          : Math.min(next.maxY, Math.max(next.minY, current.y)),
      });
    });
  }, [draggable, ref, offset, bounds, side, width, height, top, right, bottom, left]);

  return { ref, gesture, offset, animatedStyle, onLayout };
}
