import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import {
  Keyboard,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import Animated, {
  Extrapolation,
  interpolate,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  KeyboardAwareScrollView,
  KeyboardStickyView,
} from "react-native-keyboard-controller";
import { Plus } from "reicon-react-native";

import { Colors, effects, radii } from "@/theme";
import { AppIcon } from "./AppIcon";
import { ThemedText } from "./ThemedText";
import { Toast } from "./Toast/Toast";
import { ToastContext } from "./Toast/ToastProvider";

export type BottomSheetWindowProps = {
  visible: boolean;
  title: string;
  /** Keep the semantic title while showing only the close affordance. */
  headerVariant?: "standard" | "close-only";
  /** Fixed height as a viewport ratio. Omit to fit the content, capped at 80% of the viewport. */
  heightRatio?: number;
  accessibilityLabel?: string;
  backdropAccessibilityLabel?: string;
  closeAccessibilityLabel?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  overlay?: React.ReactNode;
  /** Render within a parent BottomSheetWindow overlay instead of opening another native modal. */
  presentation?: "modal" | "inline";
  scrollable?: boolean;
  /** Enable keyboard-aware scrolling when the sheet contains text inputs. */
  keyboardAware?: boolean;
  contentContainerStyle?: StyleProp<ViewStyle>;
  contentPaddingHorizontal?: boolean;
  refreshEnabled?: boolean;
  refreshing?: boolean;
  onRefresh?: () => Promise<void> | void;
  onClose: () => void;
};

function project(velocity: number, decelerationRate = 0.998) {
  "worklet";
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate);
}

const SHEET_BOTTOM_PADDING = 24;
const AUTO_HEIGHT_MIN_RATIO = 0.3;
const AUTO_HEIGHT_MAX_RATIO = 0.8;
const STANDARD_HEADER_HEIGHT = 60;
const CLOSE_ONLY_HEADER_HEIGHT = 52;
const SCROLL_CONTENT_BOTTOM_PADDING = 20;
const FOOTER_SCROLL_CONTENT_BOTTOM_PADDING = 90;

function clampHeightRatio(heightRatio: number) {
  return Math.min(Math.max(heightRatio, 0.25), AUTO_HEIGHT_MAX_RATIO);
}

const ModalRootView = GestureHandlerRootView;

export function BottomSheetWindow({
  visible,
  title,
  headerVariant = "standard",
  heightRatio,
  accessibilityLabel,
  backdropAccessibilityLabel = "Đóng cửa sổ",
  closeAccessibilityLabel = "Đóng",
  children,
  footer,
  overlay,
  presentation = "modal",
  scrollable = true,
  keyboardAware = true,
  contentContainerStyle,
  contentPaddingHorizontal = true,
  refreshEnabled,
  refreshing = false,
  onRefresh,
  onClose,
}: BottomSheetWindowProps) {
  const toastContext = useContext(ToastContext);
  const reducedMotion = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [contentHeight, setContentHeight] = useState(0);
  const [rawKeyboardVisible, setRawKeyboardVisible] = useState(false);
  const keyboardVisible = visible && scrollable && rawKeyboardVisible;
  const sheetHeight = useSharedValue(Math.round(height * 0.5));
  const translateY = useSharedValue(Math.round(height * 0.5));
  const context = useSharedValue(0);
  const isCloseOnlyHeader = headerVariant === "close-only";
  const headerHeight = isCloseOnlyHeader
    ? CLOSE_ONLY_HEADER_HEIGHT
    : STANDARD_HEADER_HEIGHT;
  const updateContentHeight = useCallback((nextHeight: number) => {
    const roundedHeight = Math.ceil(nextHeight);
    setContentHeight((currentHeight) =>
      currentHeight === roundedHeight ? currentHeight : roundedHeight,
    );
  }, []);
  const sheetSizingStyle = useMemo(() => {
    if (keyboardVisible && scrollable) {
      const safeViewportHeight = Math.max(height - insets.top, 0);
      return {
        height: safeViewportHeight,
        maxHeight: safeViewportHeight,
        minHeight: safeViewportHeight,
        marginBottom: 0,
      };
    }

    if (!heightRatio) {
      const minHeight = Math.round(height * AUTO_HEIGHT_MIN_RATIO);
      const maxHeight = Math.round(height * AUTO_HEIGHT_MAX_RATIO);
      const measuredHeight = headerHeight + contentHeight + SHEET_BOTTOM_PADDING;
      return {
        height: Math.min(Math.max(measuredHeight, minHeight), maxHeight),
        minHeight,
        maxHeight,
      };
    }

    const heightValue = Math.round(height * clampHeightRatio(heightRatio));

    return {
      height: heightValue,
      maxHeight: heightValue,
      minHeight: heightValue,
    };
  }, [contentHeight, headerHeight, height, heightRatio, insets.bottom, insets.top, keyboardVisible, scrollable]);

  useEffect(() => {
    if (visible) {
      if (reducedMotion) {
        translateY.set(0);
      } else {
        translateY.set(
          withSpring(0, {
            duration: 300,
            dampingRatio: 0.85,
            reduceMotion: ReduceMotion.System,
          }),
        );
      }
    } else {
      translateY.set(sheetHeight.get());
    }
  }, [reducedMotion, sheetHeight, translateY, visible]);

  useEffect(() => {
    if (!visible || !scrollable) {
      return;
    }

    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const showSubscription = Keyboard.addListener(showEvent, () => setRawKeyboardVisible(true));
    const hideSubscription = Keyboard.addListener(hideEvent, () => setRawKeyboardVisible(false));

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
      setRawKeyboardVisible(false);
    };
  }, [scrollable, visible]);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY([-5, 10])
        .onStart(() => {
          context.set(translateY.get());
        })
        .onUpdate((event) => {
          const next = context.get() + event.translationY;
          // Clamp translateY >= 0: only allow dragging down to dismiss, never lift upwards
          translateY.set(Math.max(0, next));
        })
        .onEnd((event) => {
          const heightValue = sheetHeight.get();
          const projected = translateY.get() + project(event.velocityY);

          if (projected > heightValue * 0.4 || event.velocityY > 500) {
            translateY.set(
              withSpring(
                heightValue,
                {
                  duration: 300,
                  dampingRatio: 1,
                  velocity: event.velocityY,
                  overshootClamping: true,
                  reduceMotion: ReduceMotion.System,
                },
                (finished) => {
                  if (finished) scheduleOnRN(onClose);
                },
              ),
            );
          } else {
            translateY.set(
              withSpring(0, {
                duration: 300,
                dampingRatio: 0.8,
                velocity: event.velocityY,
                reduceMotion: ReduceMotion.System,
              }),
            );
          }
        }),
    [context, onClose, sheetHeight, translateY],
  );

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateY.value,
      [0, Math.max(sheetHeight.value, 1)],
      [1, 0],
      Extrapolation.CLAMP,
    ),
  }));

  const headerContent = (
    <View style={[styles.header, isCloseOnlyHeader ? styles.closeOnlyHeader : null]}>
      {isCloseOnlyHeader ? null : <View style={styles.handle} />}
      {isCloseOnlyHeader ? null : (
        <ThemedText type="body" style={styles.title}>
          {title}
        </ThemedText>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={closeAccessibilityLabel}
        hitSlop={10}
        onPress={onClose}
        style={({ pressed }) => [
          styles.closeButton,
          pressed ? styles.pressed : null,
        ]}
      >
        <AppIcon icon={<Plus />} size={18} color={Colors.light.textSecondary} />
      </Pressable>
    </View>
  );

  const sheetContent = (
    <Animated.View
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityViewIsModal
      style={[styles.sheet, !scrollable && { paddingBottom: SHEET_BOTTOM_PADDING }, sheetSizingStyle, sheetStyle]}
      onLayout={(event) => {
        sheetHeight.set(event.nativeEvent.layout.height);
      }}
    >
      {scrollable ? (
        <GestureDetector gesture={pan}>{headerContent}</GestureDetector>
      ) : (
        headerContent
      )}
      {scrollable && !keyboardAware ? (
        <ScrollView
          style={styles.body}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: SCROLL_CONTENT_BOTTOM_PADDING + Math.max(SHEET_BOTTOM_PADDING, insets.bottom) }, contentPaddingHorizontal ? styles.contentPaddingHorizontal : null, footer ? styles.scrollContentWithFooter : null, contentContainerStyle]}
          onContentSizeChange={(_, nextHeight) => updateContentHeight(nextHeight)}
          showsVerticalScrollIndicator
          automaticallyAdjustKeyboardInsets
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          refreshControl={
            (refreshEnabled ?? Boolean(onRefresh)) && onRefresh ? (
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            ) : undefined
          }
        >
          {children}
        </ScrollView>
      ) : scrollable ? (
        <KeyboardAwareScrollView
          style={styles.body}
          bottomOffset={footer ? 72 : SCROLL_CONTENT_BOTTOM_PADDING}
          mode="insets"
          onContentSizeChange={(_, nextHeight) => updateContentHeight(nextHeight)}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: SCROLL_CONTENT_BOTTOM_PADDING + Math.max(SHEET_BOTTOM_PADDING, insets.bottom) },
            contentPaddingHorizontal ? styles.contentPaddingHorizontal : null,
            footer ? styles.scrollContentWithFooter : null,
            contentContainerStyle,
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          bounces={Boolean((refreshEnabled ?? Boolean(onRefresh)) && onRefresh)}
          refreshControl={
            (refreshEnabled ?? Boolean(onRefresh)) && onRefresh ? (
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            ) : undefined
          }
        >
          {children}
        </KeyboardAwareScrollView>
      ) : (
        <View
          style={[
            styles.body,
            contentPaddingHorizontal ? styles.contentPaddingHorizontal : null,
            footer ? styles.scrollContentWithFooter : null,
            contentContainerStyle,
          ]}
        >
          <View onLayout={(event) => updateContentHeight(event.nativeEvent.layout.height)}>
            {children}
          </View>
        </View>
      )}
      {footer ? (
        <KeyboardStickyView
          offset={{ closed: 0, opened: 0 }}
          style={[
            styles.footer,
            { paddingBottom: keyboardVisible ? 8 : 28 },
          ]}
        >
          {footer}
        </KeyboardStickyView>
      ) : null}
    </Animated.View>
  );

  const content = (
    <ModalRootView style={styles.root}>
      <Animated.View style={[styles.backdrop, backdropStyle]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={backdropAccessibilityLabel}
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
      </Animated.View>
      {scrollable ? (
        sheetContent
      ) : (
        <GestureDetector gesture={pan}>{sheetContent}</GestureDetector>
      )}
      {overlay ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          {overlay}
        </View>
      ) : null}
      {toastContext?.toast ? (
        <Toast
          key={toastContext.toast.key}
          message={toastContext.toast.message}
          variant={toastContext.toast.variant}
          duration={toastContext.toast.duration}
          onDismiss={toastContext.dismiss ?? (() => {})}
        />
      ) : null}
    </ModalRootView>
  );

  if (presentation === "inline") {
    return visible ? content : null;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      {content}
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
  },
  sheet: {
    backgroundColor: Colors.light.surface,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    overflow: "hidden",
    ...effects.glass,
  },
  header: {
    height: 60,
    alignItems: "center",
    justifyContent: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.light.divider,
  },
  closeOnlyHeader: {
    height: 52,
    borderBottomWidth: 0,
  },
  handle: {
    position: "absolute",
    top: 7,
    width: 61,
    height: 4,
    borderRadius: radii.pill,
    backgroundColor: Colors.light.text,
  },
  title: {
    color: Colors.light.text,
    textAlign: "center",
  },
  closeButton: {
    position: "absolute",
    right: 18,
    top: 13,
    width: 29,
    height: 29,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.light.divider,
    transform: [{ rotate: "45deg" }],
  },
  body: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 8,
    paddingBottom: SCROLL_CONTENT_BOTTOM_PADDING,
  },
  contentPaddingHorizontal: {
    paddingHorizontal: 20,
  },
  scrollContentWithFooter: {
    paddingBottom: FOOTER_SCROLL_CONTENT_BOTTOM_PADDING,
  },
  footer: {
    position: "absolute",
    left: 20,
    right: 20,
    bottom: 0,
    zIndex: 20,
  },
  pressed: {
    opacity: 0.75,
  },
});
