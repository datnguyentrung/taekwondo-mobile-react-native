import { usePathname, useRouter, type Href } from "expo-router";
import {
  TabList,
  TabSlot,
  TabTrigger,
  Tabs,
  type TabListProps,
  type TabTriggerSlotProps,
} from "expo-router/ui";
import { Platform, Pressable, StyleSheet, View } from "react-native";

import { env } from "@/config/env";
import { canAll, canAny, usePermissions } from "@/features/authorization";
import { useNotificationStore } from "@/features/notification/store/notification.store";
import { AppIcon } from "@/shared/ui/AppIcon";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, effects, radii, typography } from "@/theme";

import { ChatbotFab } from "./components/ChatbotFab";
import { VISIBLE_APP_TABS, type AppTabConfig } from "./appTabs.config";
import { useTabsPrefetch } from "./useTabsPrefetch";

type TabButtonProps = TabTriggerSlotProps & {
  tab: AppTabConfig;
};

export default function AppTabsLayout() {
  useTabsPrefetch();
  const router = useRouter();
  const permissions = usePermissions();
  const pathname = usePathname();
  const isCheckInScreen =
    pathname === "/check-in" || pathname.startsWith("/check-in");

  const visibleTabs = VISIBLE_APP_TABS.filter((tab) => {
    const requiredAll = tab.requiredPermissions ?? [];
    const requiredAny = tab.requiredAnyPermissions ?? [];
    const passesAll = requiredAll.length === 0 || canAll(permissions, requiredAll);
    const passesAny = requiredAny.length === 0 || canAny(permissions, requiredAny);
    return passesAll && passesAny;
  });

  return (
    <Tabs>
      <TabSlot style={styles.slot} />
      <TabList asChild>
        <CustomTabList isHidden={isCheckInScreen}>
          {visibleTabs.map((tab) => (
            <TabTrigger key={tab.name} name={tab.name} href={tab.href} asChild>
              <TabButton tab={tab} />
            </TabTrigger>
          ))}
        </CustomTabList>
      </TabList>
      {env.aiAssistantEnabled && !isCheckInScreen ? (
        <ChatbotFab
          draggable={true}
          onPress={() => router.push("/support")}
          onSelectAction={(href) => router.push(href as Href)}
        />
      ) : null}
    </Tabs>
  );
}

function CustomTabList({
  children,
  isHidden,
  style: _style,
  ...props
}: TabListProps & { isHidden?: boolean }) {
  return (
    <View
      {...props}
      pointerEvents={isHidden ? "none" : "box-none"}
      style={[styles.tabListContainer, isHidden && styles.hidden]}
    >
      <View style={styles.tabList}>{children}</View>
    </View>
  );
}

function TabButton({ tab, isFocused, ...props }: TabButtonProps) {
  const active = Boolean(isFocused);
  const unreadCount = useNotificationStore((state) =>
    tab.name === "notifications" ? state.unreadCount : 0,
  );
  const badge =
    tab.name === "notifications" && unreadCount > 0
      ? unreadCount > 99
        ? "99+"
        : unreadCount
      : undefined;
  const iconName = active && tab.activeIcon ? tab.activeIcon : tab.icon;
  const iconColor = active ? Colors.light.primary : Colors.light.textSecondary;

  if (tab.centerAction) {
    const { ref: _ref, ...pressableProps } = props as any;
    return (
      <Pressable
        {...pressableProps}
        accessibilityRole="tab"
        accessibilityLabel={tab.label}
        accessibilityState={{ selected: active }}
        style={({ pressed }) => [
          styles.centerTabButton,
          pressed ? styles.pressed : null,
        ]}
      >
        <View style={styles.centerButton}>
          <AppIcon icon={iconName} size={40} color={Colors.light.surface} />
        </View>
      </Pressable>
    );
  }

  const { ref: _ref, ...pressableProps } = props as any;
  const accessibilityLabel = badge
    ? `${tab.label}, ${unreadCount} chưa đọc`
    : tab.label;
  return (
    <Pressable
      {...pressableProps}
      accessibilityRole="tab"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        styles.tabButton,
        pressed ? styles.pressed : null,
      ]}
    >
      <View style={styles.iconContainer}>
        <AppIcon icon={iconName} size={35} color={iconColor} />
        {badge !== undefined ? (
          <View style={[styles.badge, !active && styles.badgeInactive]}>
            <ThemedText
              type="caption"
              style={[styles.badgeText, !active && styles.badgeTextInactive]}
            >
              {badge}
            </ThemedText>
          </View>
        ) : null}
      </View>
      <ThemedText
        type="featureLabel"
        style={[styles.tabLabel, active ? styles.tabLabelActive : null]}
      >
        {tab.label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  slot: {
    flex: 1,
  },
  tabListContainer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 22,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  tabList: {
    width: "100%",
    // maxWidth: 500,
    height: 70,
    borderRadius: radii.lg,
    backgroundColor: "rgba(255, 255, 255, 1)",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    opacity: 0.8,
    // shadowColor: "#000000",
    // shadowOffset: { width: 0, height: 0 },
    // shadowOpacity: 0.2,
    // shadowRadius: 3,
    // elevation: 2,
    ...effects.card,
  },
  tabButton: {
    flex: 1,
    // minHeight: 62,
    alignItems: "center",
    justifyContent: "center",
    gap: 1,
  },
  iconContainer: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: -2,
    right: -8,
    minWidth: 20,
    height: 16,
    borderRadius: radii.pill,
    backgroundColor: Colors.light.surface,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
    ...effects.card,
  },
  badgeText: {
    color: Colors.light.primary,
    textAlign: "center",
    textAlignVertical: "center",
    includeFontPadding: false,
    fontSize: 10,
    lineHeight: Platform.OS === "ios" ? 12 : 13,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
  badgeInactive: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.surface,
  },
  badgeTextInactive: {
    color: Colors.light.surface,
  },
  centerTabButton: {
    flex: 1,
    minHeight: 62,
    alignItems: "center",
    justifyContent: "center",
  },
  centerButton: {
    width: 50,
    height: 50,
    borderRadius: radii.md,
    backgroundColor: Colors.light.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  tabLabel: {
    color: Colors.light.textSecondary,
    textAlign: "center",
    ...typography.caption,
  },
  tabLabelActive: {
    color: Colors.light.primary,
  },
  pressed: {
    opacity: 0.75,
  },
  hidden: {
    display: "none",
  },
});
