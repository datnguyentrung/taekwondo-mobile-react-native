import { useCallback, useEffect, useRef, useState, type ComponentRef } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from "react-native";
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, activeEffect, fontFamilies } from "@/theme";

import type {
  UnderlineTabItem,
  UnderlineTabsProps,
} from "./underlineTabs.types";

type LayoutRect = {
  x: number;
  width: number;
};

const INDICATOR_DURATION_MS = 200;
const INDICATOR_EASING = Easing.out(Easing.cubic);

export function UnderlineTabs<T extends string = string>({
  items,
  value,
  onChange,
  mode = "fixed",
  indicatorWidth = "tab",
  showDivider = true,
  animated = true,
  style,
  testID,
}: UnderlineTabsProps<T>) {
  const reducedMotion = useReducedMotion();
  const shouldAnimate = animated && !reducedMotion;

  const scrollViewRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const containerWidthRef = useRef(0);
  const tabLayoutsRef = useRef<Partial<Record<string, LayoutRect>>>({});
  const labelLayoutsRef = useRef<Partial<Record<string, LayoutRect>>>({});
  const hasMountedIndicatorRef = useRef(false);
  const lastScrolledValueRef = useRef<string | null>(null);

  const [layoutTick, setLayoutTick] = useState(0);
  const [indicatorVisible, setIndicatorVisible] = useState(false);

  const indicatorX = useSharedValue(0);
  const indicatorW = useSharedValue(0);

  const activeItem = items.find((item) => item.value === value);
  const hasValidActive = Boolean(activeItem);

  const syncIndicator = useCallback(
    (animateTransition: boolean) => {
      if (!hasValidActive) {
        setIndicatorVisible(false);
        return;
      }

      const tabRect = tabLayoutsRef.current[value];
      if (!tabRect || tabRect.width <= 0) {
        setIndicatorVisible(false);
        return;
      }

      let targetX = tabRect.x;
      let targetW = tabRect.width;

      if (indicatorWidth === "label") {
        const labelRect = labelLayoutsRef.current[value];
        if (!labelRect || labelRect.width <= 0) {
          setIndicatorVisible(false);
          return;
        }
        targetX = tabRect.x + labelRect.x;
        targetW = labelRect.width;
      }

      if (!hasMountedIndicatorRef.current || !animateTransition) {
        indicatorX.set(targetX);
        indicatorW.set(targetW);
        hasMountedIndicatorRef.current = true;
        setIndicatorVisible(true);
        return;
      }

      setIndicatorVisible(true);
      indicatorX.set(
        withTiming(targetX, {
          duration: INDICATOR_DURATION_MS,
          easing: INDICATOR_EASING,
          reduceMotion: ReduceMotion.System,
        }),
      );
      indicatorW.set(
        withTiming(targetW, {
          duration: INDICATOR_DURATION_MS,
          easing: INDICATOR_EASING,
          reduceMotion: ReduceMotion.System,
        }),
      );
    },
    [hasValidActive, indicatorW, indicatorWidth, indicatorX, value],
  );

  const scrollActiveTabIntoView = useCallback(
    (animateScroll: boolean) => {
      if (mode !== "scrollable" || !hasValidActive) return;
      const containerWidth = containerWidthRef.current;
      const tabRect = tabLayoutsRef.current[value];
      if (!tabRect || containerWidth <= 0) return;

      const targetScrollX = Math.max(
        0,
        tabRect.x + tabRect.width / 2 - containerWidth / 2,
      );
      scrollViewRef.current?.scrollTo({
        x: targetScrollX,
        animated: animateScroll,
      });
      lastScrolledValueRef.current = value;
    },
    [hasValidActive, mode, value],
  );

  useEffect(() => {
    syncIndicator(shouldAnimate);
  }, [items, layoutTick, shouldAnimate, syncIndicator, value]);

  useEffect(() => {
    if (mode !== "scrollable") return;
    if (lastScrolledValueRef.current === value) return;
    scrollActiveTabIntoView(shouldAnimate);
  }, [layoutTick, mode, scrollActiveTabIntoView, shouldAnimate, value]);

  const handleContainerLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const nextWidth = event.nativeEvent.layout.width;
      if (nextWidth > 0 && nextWidth !== containerWidthRef.current) {
        containerWidthRef.current = nextWidth;
        setLayoutTick((tick) => tick + 1);
      }
    },
    [],
  );

  const handleTabLayout = useCallback(
    (tabValue: string, event: LayoutChangeEvent) => {
      const { x, width } = event.nativeEvent.layout;
      const prev = tabLayoutsRef.current[tabValue];
      if (!prev || prev.x !== x || prev.width !== width) {
        tabLayoutsRef.current[tabValue] = { x, width };
        setLayoutTick((tick) => tick + 1);
      }
    },
    [],
  );

  const handleLabelLayout = useCallback(
    (tabValue: string, event: LayoutChangeEvent) => {
      const { x, width } = event.nativeEvent.layout;
      const prev = labelLayoutsRef.current[tabValue];
      if (!prev || prev.x !== x || prev.width !== width) {
        labelLayoutsRef.current[tabValue] = { x, width };
        setLayoutTick((tick) => tick + 1);
      }
    },
    [],
  );

  const handlePressTab = useCallback(
    (item: UnderlineTabItem<T>) => {
      if (item.disabled || item.value === value) return;
      onChange(item.value);
    },
    [onChange, value],
  );

  const indicatorAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.get() }],
    width: indicatorW.get(),
  }));

  if (items.length === 0) {
    return showDivider ? (
      <View testID={testID} style={[styles.root, styles.emptyRoot, style]}>
        <View style={styles.divider} />
      </View>
    ) : null;
  }

  const tabsContent = (
    <View style={[styles.tabsRow, mode === "fixed" ? styles.fixedRow : null]}>
      {items.map((item) => {
        const isActive = item.value === value;
        const isDisabled = Boolean(item.disabled);
        const countSuffix =
          item.count !== undefined ? ` (${item.count})` : "";
        const resolvedA11yLabel =
          item.accessibilityLabel ?? `${item.label}${countSuffix}`;

        return (
          <Pressable
            key={item.value}
            testID={testID ? `${testID}-tab-${item.value}` : undefined}
            accessibilityRole="tab"
            accessibilityLabel={resolvedA11yLabel}
            accessibilityState={{
              selected: isActive,
              disabled: isDisabled,
            }}
            disabled={isDisabled}
            onLayout={(event) => handleTabLayout(item.value, event)}
            onPress={() => handlePressTab(item)}
            style={({ pressed }) => [
              styles.tab,
              mode === "fixed" ? styles.fixedTab : styles.scrollableTab,
              isDisabled ? styles.disabledTab : null,
              !isDisabled ? activeEffect(pressed, "pressed") : null,
            ]}
          >
            <View
              onLayout={(event) => handleLabelLayout(item.value, event)}
              style={styles.labelContainer}
            >
              <ThemedText
                type="featureLabel"
                numberOfLines={1}
                ellipsizeMode="tail"
                style={[
                  styles.label,
                  isActive ? styles.activeLabel : styles.inactiveLabel,
                ]}
              >
                {item.label}
                {item.count !== undefined ? (
                  <ThemedText
                    type="featureLabel"
                    style={[
                      styles.countText,
                      isActive ? styles.activeLabel : styles.inactiveLabel,
                    ]}
                  >
                    {` (${item.count})`}
                  </ThemedText>
                ) : null}
              </ThemedText>
            </View>
          </Pressable>
        );
      })}

      {hasValidActive && indicatorVisible ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.indicator, indicatorAnimatedStyle]}
        />
      ) : null}
    </View>
  );

  return (
    <View
      testID={testID}
      accessibilityRole="tablist"
      onLayout={handleContainerLayout}
      style={[styles.root, style]}
    >
      {mode === "scrollable" ? (
        <ScrollView
          ref={scrollViewRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          bounces={false}
          contentContainerStyle={styles.scrollContent}
        >
          {tabsContent}
        </ScrollView>
      ) : (
        tabsContent
      )}

      {showDivider ? <View pointerEvents="none" style={styles.divider} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: "transparent",
    minHeight: 48,
    position: "relative",
  },
  emptyRoot: {
    minHeight: 1,
    justifyContent: "flex-end",
  },
  scrollContent: {
    flexGrow: 1,
  },
  tabsRow: {
    flexDirection: "row",
    alignItems: "stretch",
    minHeight: 48,
    position: "relative",
  },
  fixedRow: {
    width: "100%",
  },
  tab: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
  },
  fixedTab: {
    flex: 1,
    paddingHorizontal: 8,
  },
  scrollableTab: {
    paddingHorizontal: 16,
  },
  disabledTab: {
    opacity: 0.45,
  },
  labelContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    maxWidth: "100%",
  },
  label: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  activeLabel: {
    color: Colors.light.primary,
    fontFamily: fontFamilies.robotoSemiBold,
    fontWeight: "600",
  },
  inactiveLabel: {
    color: Colors.light.textSecondary,
    fontFamily: fontFamilies.robotoMedium,
    fontWeight: "500",
  },
  countText: {
    fontSize: 13,
    lineHeight: 20,
  },
  indicator: {
    position: "absolute",
    left: 0,
    bottom: 0,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: Colors.light.primary,
  },
  divider: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
  },
});
