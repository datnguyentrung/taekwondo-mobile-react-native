import { AppIcon } from "@/shared/ui/AppIcon";
import { ThemedText } from "@/shared/ui/ThemedText";
import { getWindowDimensions } from "@/shared/utils/windowDimensions";
import { Colors, effects, typography } from "@/theme";
import type { AppIconElement } from "@/theme/icons";
import { useRouter } from "expo-router";
import { isValidElement, useCallback, type ReactNode } from "react";
import { needsRecovery } from "@/infrastructure/query/connectivity";
import { connectionRecovery } from "@/infrastructure/query/connectionRecovery";
import type { StyleProp, ViewStyle } from "react-native";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { ChevronLeft } from "reicon-react-native";
import { DefaultHeaderActions } from "../components/DefaultHeaderActions";
import { HeaderActionButton } from "../components/HeaderActionButton";

const { height } = getWindowDimensions();

export type StackHeaderAction = {
  icon: AppIconElement;
  label: string;
  badge?: string | number;
  badgeVariant?: "dot" | "count";
  color?: string;
  onPress?: () => void;
  testID?: string;
};

export type StackScreenLayoutProps = {
  title: string;
  children: ReactNode;
  rightActions?: ReactNode | StackHeaderAction[] | ReactNode[];
  contentContainerStyle?: StyleProp<ViewStyle>;
  floatingContent?: ReactNode;
  scrollEnabled?: boolean;
  keyboardAware?: boolean;
  keyboardBottomOffset?: number;
  refreshEnabled?: boolean;
  refreshing?: boolean;
  onRefresh?: () => Promise<void> | void;
  onBackPress?: () => void;
  headerVariant?: "default" | "dark";
};

export default function StackScreenLayout({
  title,
  children,
  rightActions,
  contentContainerStyle,
  floatingContent,
  scrollEnabled = true,
  keyboardAware = false,
  keyboardBottomOffset = 24,
  refreshEnabled = true,
  refreshing: controlledRefreshing,
  onRefresh: customOnRefresh,
  onBackPress,
  headerVariant = "default",
}: StackScreenLayoutProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const isDarkHeader = headerVariant === "dark";
  const actionColor = isDarkHeader ? Colors.light.surface : Colors.light.text;
  const refreshing = controlledRefreshing ?? false;
  const onRefresh = useCallback(async () => {
    if (needsRecovery()) {
      await Promise.all([
        connectionRecovery.trigger("pull-to-refresh"),
        Promise.resolve(customOnRefresh?.()),
      ]);
      return;
    }
    await customOnRefresh?.();
  }, [customOnRefresh]);

  return (
    <SafeAreaView edges={["left", "right"]} style={styles.safeArea}>
      <View
        style={[
          styles.header,
          isDarkHeader ? styles.darkHeader : null,
          { paddingTop: Math.max(insets.top, 16) },
        ]}
      >
        <View style={styles.headerContent}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quay lại"
            hitSlop={10}
            onPress={() => {
              if (onBackPress) {
                onBackPress();
                return;
              }
              if (router.canGoBack()) {
                router.back();
              } else {
                router.push("/");
              }
            }}
            style={({ pressed }) => [
              styles.backButton,
              pressed ? styles.pressed : null,
            ]}
          >
            <AppIcon icon={<ChevronLeft />} color={actionColor} />
          </Pressable>
          <View style={styles.titleContainer} pointerEvents="none">
            <ThemedText
              type="heading"
              numberOfLines={1}
              ellipsizeMode="tail"
              style={[styles.title, isDarkHeader ? styles.darkTitle : null]}
            >
              {title}
            </ThemedText>
          </View>
          <View style={styles.actions}>
            {Array.isArray(rightActions)
              ? rightActions.map((action, i) =>
                  isValidElement(action) ? (
                    action
                  ) : (
                    <HeaderActionButton
                      key={`${(action as StackHeaderAction).label}-${i}`}
                      icon={(action as StackHeaderAction).icon}
                      label={(action as StackHeaderAction).label}
                      badge={(action as StackHeaderAction).badge}
                      badgeVariant={(action as StackHeaderAction).badgeVariant}
                      color={(action as StackHeaderAction).color ?? actionColor}
                      onPress={(action as StackHeaderAction).onPress}
                      testID={(action as StackHeaderAction).testID}
                    />
                  ),
                )
              : (rightActions ?? <DefaultHeaderActions color={actionColor} />)}
          </View>
        </View>
      </View>

      {scrollEnabled ? (
        keyboardAware ? (
          <KeyboardAwareScrollView
            style={styles.scroll}
            contentInsetAdjustmentBehavior="never"
            automaticallyAdjustKeyboardInsets={false}
            bottomOffset={keyboardBottomOffset}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.content, contentContainerStyle]}
            refreshControl={refreshEnabled && customOnRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.light.primary} colors={[Colors.light.primary]} /> : undefined}
          >
            {children}
          </KeyboardAwareScrollView>
        ) : (
          <ScrollView
            style={styles.scroll}
            contentInsetAdjustmentBehavior="never"
            automaticallyAdjustKeyboardInsets
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.content, contentContainerStyle]}
            refreshControl={refreshEnabled && customOnRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.light.primary} colors={[Colors.light.primary]} /> : undefined}
          >
            {children}
          </ScrollView>
        )
      ) : (
        <View style={[styles.scroll, styles.content, contentContainerStyle]}>
          {children}
        </View>
      )}

      {floatingContent}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  header: {
    backgroundColor: Colors.light.surface,
    ...effects.soft,
  },
  darkHeader: { backgroundColor: "#202020" },
  headerContent: {
    height: height * 0.08,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    gap: 18,
  },
  backButton: {
    width: 28,
    minHeight: 44,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  titleContainer: {
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
  },
  title: {
    color: Colors.light.text,
    textAlign: "left",
    ...typography.heading,
  },
  darkTitle: { color: Colors.light.surface },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  scroll: {
    flex: 1,
  },
  content: {
    // paddingTop: 16,
    // paddingBottom: 32,
    gap: 20,
  },
  pressed: {
    opacity: 0.75,
  },
});
