import { useEffect } from "react";
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ChevronDown,
  Plus,
  Ranking,
  Users2,
  VideoPlay,
  Widget,
} from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { ThemedText } from "@/shared/ui/ThemedText";
import {
  Colors,
  Spacing,
  activeEffect,
  effects,
  hexToRgba,
  radii,
} from "@/theme";
import type { AppIconElement } from "@/theme/icons";
import { MARKETING_TABS } from "../constants/marketing.constants";
import type { MarketingTabKey } from "../domain/marketing.types";

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

export function formatCompactVi(value: number | null): string {
  if (value === null) return "—";
  if (value >= 1000) {
    const k = value / 1000;
    const formatted = Number.isInteger(k) ? k.toString() : k.toFixed(1).replace(".", ",");
    return `${formatted}K`;
  }
  return value.toLocaleString("vi-VN");
}

export function formatNumberVi(value: number | null): string {
  if (value === null) return "—";
  return value.toLocaleString("vi-VN");
}

export function FilterPillButton({
  label,
  icon,
  onPress,
  style,
}: {
  label: string;
  icon?: AppIconElement;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.filterPill,
        activeEffect(pressed, "pressedScale"),
        style,
      ]}
    >
      <View style={styles.filterPillLeft}>
        {icon ? (
          <AppIcon icon={icon} size={16} color={Colors.light.textSecondary} />
        ) : null}
        <ThemedText
          type="bodySmall"
          numberOfLines={1}
          style={styles.filterPillText}
        >
          {label}
        </ThemedText>
      </View>
      <AppIcon icon={<ChevronDown />} size={16} color={Colors.light.textSecondary} />
    </Pressable>
  );
}

export function MarketingSectionHeader({
  title,
  actionLabel,
  onAction,
  actionVariant = "link",
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  actionVariant?: "link" | "primaryButton";
}) {
  return (
    <View style={styles.sectionHeader}>
      <ThemedText type="title" style={styles.sectionTitle}>
        {title}
      </ThemedText>
      {actionLabel && onAction ? (
        actionVariant === "primaryButton" ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={actionLabel}
            onPress={onAction}
            style={({ pressed }) => [
              styles.primaryActionChip,
              activeEffect(pressed, "pressedScale"),
            ]}
          >
            <AppIcon icon={<Plus />} size={15} color={Colors.light.surface} />
            <ThemedText type="featureLabel" style={styles.primaryActionChipText}>
              {actionLabel}
            </ThemedText>
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={actionLabel}
            hitSlop={8}
            onPress={onAction}
            style={({ pressed }) => [
              styles.linkAction,
              activeEffect(pressed, "pressed"),
            ]}
          >
            <ThemedText type="bodySmall" style={styles.linkActionText}>
              {actionLabel}
            </ThemedText>
          </Pressable>
        )
      ) : null}
    </View>
  );
}

export function KpiMetricCard({
  label,
  value,
  delta,
  deltaTone = "success",
  icon,
  onPress,
  style,
}: {
  label: string;
  value: string;
  delta?: string;
  deltaTone?: "success" | "warning" | "error" | "neutral";
  icon?: AppIconElement;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const deltaColor =
    deltaTone === "success"
      ? Colors.light.success
      : deltaTone === "warning"
        ? Colors.light.warning
        : deltaTone === "error"
          ? Colors.light.error
          : Colors.light.textSecondary;

  const content = (
    <>
      <View style={styles.kpiTopRow}>
        {icon ? (
          <AppIcon icon={icon} size={16} color={Colors.light.textSecondary} />
        ) : null}
        <ThemedText
          type="bodySmall"
          numberOfLines={1}
          style={styles.kpiLabel}
        >
          {label}
        </ThemedText>
      </View>
      <ThemedText type="heading" style={styles.kpiValue}>
        {value}
      </ThemedText>
      {delta ? (
        <ThemedText
          type="caption"
          numberOfLines={1}
          style={[styles.kpiDelta, { color: deltaColor }]}
        >
          {delta}
        </ThemedText>
      ) : null}
    </>
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}`}
        onPress={onPress}
        style={({ pressed }) => [
          styles.kpiCard,
          activeEffect(pressed, "pressedScale"),
          style,
        ]}
      >
        {content}
      </Pressable>
    );
  }

  return <View style={[styles.kpiCard, style]}>{content}</View>;
}

export function MarketingProgressBar({
  progress,
  color = Colors.light.primary,
  trackColor = hexToRgba(Colors.light.divider, 0.35),
  height = 8,
}: {
  progress: number;
  color?: string;
  trackColor?: string;
  height?: number;
}) {
  const clamped = Math.max(0, Math.min(1, progress));
  const reducedMotion = useReducedMotion();
  const widthPercent = useSharedValue(reducedMotion ? clamped * 100 : 0);

  useEffect(() => {
    const target = clamped * 100;
    if (reducedMotion) {
      widthPercent.value = target;
    } else {
      widthPercent.value = withTiming(target, {
        duration: 280,
        easing: EASE_OUT,
      });
    }
  }, [clamped, reducedMotion, widthPercent]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${widthPercent.value}%`,
  }));

  return (
    <View
      style={[
        styles.progressTrack,
        { height, borderRadius: height / 2, backgroundColor: trackColor },
      ]}
    >
      <Animated.View
        style={[
          styles.progressFill,
          { height, borderRadius: height / 2, backgroundColor: color },
          fillStyle,
        ]}
      />
    </View>
  );
}

const TAB_ICON_MAP: Record<MarketingTabKey, AppIconElement> = {
  overview: <Widget />,
  enrollment: <Users2 />,
  content: <VideoPlay />,
  team: <Ranking />,
};

export function MarketingBottomBar({
  activeTab,
  onSelectTab,
}: {
  activeTab: MarketingTabKey;
  onSelectTab: (tab: MarketingTabKey) => void;
}) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.bottomBarContainer,
        { paddingBottom: Math.max(insets.bottom, 10) },
      ]}
    >
      <View accessibilityRole="tablist" style={styles.bottomBar}>
        {MARKETING_TABS.map((tab) => {
          const active = tab.key === activeTab;
          const color = active
            ? Colors.light.primary
            : Colors.light.textSecondary;
          return (
            <Pressable
              key={tab.key}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: active }}
              onPress={() => onSelectTab(tab.key)}
              style={({ pressed }) => [
                styles.bottomTabButton,
                activeEffect(pressed, "pressed"),
              ]}
            >
              <AppIcon icon={TAB_ICON_MAP[tab.key]} size={22} color={color} />
              <ThemedText
                type="caption"
                numberOfLines={1}
                style={[
                  styles.bottomTabLabel,
                  { color },
                  active ? styles.bottomTabLabelActive : null,
                ]}
              >
                {tab.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  filterPill: {
    flex: 1,
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.two,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: Colors.light.surface,
    borderRadius: radii.md,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: Colors.light.divider,
  },
  filterPillLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minWidth: 0,
  },
  filterPillText: {
    color: Colors.light.text,
    fontSize: 14,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  sectionTitle: {
    flex: 1,
    color: Colors.light.text,
  },
  linkAction: {
    minHeight: 36,
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  linkActionText: {
    color: Colors.light.textSecondary,
    fontSize: 14,
  },
  primaryActionChip: {
    minHeight: 36,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.md,
    borderCurve: "continuous",
    backgroundColor: Colors.light.header,
  },
  primaryActionChipText: {
    color: Colors.light.surface,
    fontSize: 13,
  },
  kpiCard: {
    flex: 1,
    minWidth: "47%",
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.65),
    padding: 14,
    gap: 6,
    ...effects.soft,
  },
  kpiTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  kpiLabel: {
    flex: 1,
    color: Colors.light.textSecondary,
    fontSize: 13,
  },
  kpiValue: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "700",
    color: Colors.light.text,
  },
  kpiDelta: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600",
  },
  progressTrack: {
    width: "100%",
    overflow: "hidden",
  },
  progressFill: {
    position: "absolute",
    left: 0,
    top: 0,
  },
  bottomBarContainer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.light.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.light.divider,
    paddingTop: 6,
    paddingHorizontal: 12,
    ...effects.soft,
  },
  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
  },
  bottomTabButton: {
    flex: 1,
    minHeight: 46,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    paddingVertical: 4,
  },
  bottomTabLabel: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "500",
  },
  bottomTabLabelActive: {
    fontWeight: "700",
  },
});
