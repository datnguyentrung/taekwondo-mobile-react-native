import * as Haptics from "expo-haptics";
import {
  type ComponentRef,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  AccessibilityInfo,
  Image,
  Keyboard,
  LayoutAnimation,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  UIManager,
  View,
  useWindowDimensions,
} from "react-native";
import {
  Check,
  CloseCircle,
  Gallery,
  Microphone,
  Search,
  Send,
  Sound,
  Sparkle,
} from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, activeEffect, fontFamilies, hexToRgba, radii } from "@/theme";
import type { ChatReplyPreview } from "../domain/chat.types";

type ChatComposerBarProps = {
  peerName: string;
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  onPickImage: () => void;
  onToggleQuickActions: () => void;
  showQuickActions: boolean;
  pendingImageUri: string | null;
  onClearPendingImage: () => void;
  replyingTo: ChatReplyPreview | null;
  onCancelReply: () => void;
  onFocusChange: (focused: boolean) => void;
  isMenuOpen?: boolean;
  onMenuOpenChange?: (open: boolean) => void;
};

const BASE_LINE_HEIGHT = 24;
const MAX_LINES = 5;
const COMPACT_HORIZONTAL_GAP = 4;
const DEFAULT_LEFT_TOOLBAR_WIDTH = 44;
const DEFAULT_RIGHT_TOOLBAR_WIDTH = 132;

function animateLayout(reduceMotion: boolean) {
  if (reduceMotion) return;
  if (Platform.OS === "android") {
    UIManager.setLayoutAnimationEnabledExperimental?.(true);
  }
  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
}

/**
 * ChatGPT-style expandable composer bar.
 * Keeps one stable TextInput identity across compact and expanded states so
 * cursor position, keyboard, and Vietnamese IME composition are preserved.
 */
export function ChatComposerBar({
  peerName,
  value,
  onChangeText,
  onSend,
  onPickImage,
  onToggleQuickActions,
  showQuickActions,
  pendingImageUri,
  onClearPendingImage,
  replyingTo,
  onCancelReply,
  onFocusChange,
  isMenuOpen: controlledMenuOpen,
  onMenuOpenChange,
}: ChatComposerBarProps) {
  const { fontScale } = useWindowDimensions();
  const minInputHeight = Math.ceil(BASE_LINE_HEIGHT * fontScale);
  const maxInputHeight = minInputHeight * MAX_LINES;

  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [isEditing, setIsEditing] = useState(false);
  const isEditingRef = useRef(false);
  const [internalMenuOpen, setInternalMenuOpen] = useState(false);
  const isMenuOpen = controlledMenuOpen ?? internalMenuOpen;
  const setMenuOpen = useCallback(
    (next: boolean) => {
      if (controlledMenuOpen === undefined) {
        setInternalMenuOpen(next);
      }
      onMenuOpenChange?.(next);
    },
    [controlledMenuOpen, onMenuOpenChange],
  );
  const [reduceMotion, setReduceMotion] = useState(false);
  const [contentHeight, setContentHeight] = useState(minInputHeight);
  const [leftToolbarWidth, setLeftToolbarWidth] = useState(
    DEFAULT_LEFT_TOOLBAR_WIDTH,
  );
  const [rightToolbarWidth, setRightToolbarWidth] = useState(
    DEFAULT_RIGHT_TOOLBAR_WIDTH,
  );

  const hasDraft = value.length > 0;
  const canSend = value.trim().length > 0 || Boolean(pendingImageUri);
  const isExpanded =
    isEditing || hasDraft || Boolean(pendingImageUri) || Boolean(replyingTo);

  const effectiveContentHeight = hasDraft ? contentHeight : minInputHeight;
  const inputHeight = Math.min(
    maxInputHeight,
    Math.max(minInputHeight, effectiveContentHeight),
  );
  const shouldScroll = effectiveContentHeight > maxInputHeight;

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReduceMotion(enabled);
      })
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReduceMotion,
    );
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  const handleChangeText = useCallback(
    (nextText: string) => {
      if (nextText.length === 0) {
        setContentHeight(minInputHeight);
      }
      onChangeText(nextText);
    },
    [minInputHeight, onChangeText],
  );

  const handleSend = useCallback(() => {
    setMenuOpen(false);
    setContentHeight(minInputHeight);
    onSend();
  }, [minInputHeight, onSend, setMenuOpen]);

  const updateEditing = useCallback(
    (nextEditing: boolean) => {
      if (nextEditing) {
        setMenuOpen(false);
      }
      if (isEditingRef.current === nextEditing) return;
      const willChangeLayout = !hasDraft && !pendingImageUri && !replyingTo;
      if (willChangeLayout) {
        animateLayout(reduceMotion);
      }
      isEditingRef.current = nextEditing;
      setIsEditing(nextEditing);
      onFocusChange(nextEditing);
    },
    [
      hasDraft,
      onFocusChange,
      pendingImageUri,
      reduceMotion,
      replyingTo,
      setMenuOpen,
    ],
  );

  useEffect(() => {
    const hideSubscription = Keyboard.addListener("keyboardDidHide", () => {
      if (!isEditingRef.current) return;
      updateEditing(false);
      // Android can keep native focus after hardware-back keyboard dismissal;
      // blurring ensures the next tap triggers onFocus cleanly.
      inputRef.current?.blur();
    });

    const showSubscription = Keyboard.addListener("keyboardDidShow", () => {
      if (inputRef.current?.isFocused?.() && !isEditingRef.current) {
        updateEditing(true);
      }
    });

    return () => {
      hideSubscription.remove();
      showSubscription.remove();
    };
  }, [updateEditing]);

  const handleUtilityPress = () => {
    setMenuOpen(false);
    void Haptics.selectionAsync().catch(() => {});
  };

  return (
    <View style={styles.container}>
      {replyingTo ? (
        <View style={styles.previewBanner}>
          <View style={styles.replyAccent} />
          <View style={styles.previewTextWrap}>
            <ThemedText type="caption" style={styles.previewTitle}>
              Đang trả lời {replyingTo.senderName}
            </ThemedText>
            <ThemedText
              type="caption"
              numberOfLines={1}
              style={styles.previewSubtitle}
            >
              {replyingTo.snippet}
            </ThemedText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Hủy trả lời"
            hitSlop={8}
            onPress={onCancelReply}
            style={styles.previewCloseButton}
          >
            <AppIcon
              icon={<CloseCircle />}
              size={20}
              color={Colors.light.textSecondary}
            />
          </Pressable>
        </View>
      ) : null}

      {pendingImageUri ? (
        <View style={styles.imagePreviewRow}>
          <View style={styles.imagePreviewWrap}>
            <Image
              source={{ uri: pendingImageUri }}
              style={styles.imagePreview}
              resizeMode="cover"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Bỏ ảnh đính kèm"
              onPress={onClearPendingImage}
              style={styles.removeImageButton}
            >
              <AppIcon
                icon={<CloseCircle weight="Filled" />}
                size={20}
                color={Colors.light.primary}
              />
            </Pressable>
          </View>
        </View>
      ) : null}

      <View
        style={[styles.composer, isEditing ? styles.composerFocused : null]}
      >
        {isMenuOpen ? (
          <View style={styles.menu}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Chọn ảnh"
              onPress={() => {
                setMenuOpen(false);
                onPickImage();
              }}
              style={({ pressed }) => [
                styles.menuItem,
                activeEffect(pressed, "pressedScale"),
              ]}
            >
              <View style={styles.menuIcon}>
                <AppIcon
                  icon={<Gallery />}
                  size={21}
                  color={Colors.light.text}
                />
              </View>
              <ThemedText style={styles.menuLabel}>Ảnh</ThemedText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Bật hoặc tắt gợi ý nhanh"
              onPress={() => {
                setMenuOpen(false);
                onToggleQuickActions();
              }}
              style={({ pressed }) => [
                styles.menuItem,
                activeEffect(pressed, "pressedScale"),
              ]}
            >
              <View style={styles.menuIcon}>
                <AppIcon
                  icon={<Sparkle />}
                  size={21}
                  color={Colors.light.primary}
                />
              </View>
              <ThemedText style={styles.menuLabel}>Gợi ý nhanh</ThemedText>
              {showQuickActions ? (
                <AppIcon
                  icon={<Check />}
                  size={20}
                  color={Colors.light.primary}
                />
              ) : null}
            </Pressable>
          </View>
        ) : null}

        <View
          style={[
            styles.inputSlot,
            isExpanded
              ? styles.inputSlotExpanded
              : {
                  paddingLeft: leftToolbarWidth + COMPACT_HORIZONTAL_GAP,
                  paddingRight: rightToolbarWidth + COMPACT_HORIZONTAL_GAP,
                },
          ]}
        >
          <TextInput
            ref={inputRef}
            testID="chat-composer-input"
            value={value}
            onChangeText={handleChangeText}
            onPressIn={() => setMenuOpen(false)}
            onFocus={() => updateEditing(true)}
            onBlur={() => updateEditing(false)}
            placeholder={`Hỏi ${peerName} ...`}
            placeholderTextColor={Colors.light.textSecondary}
            multiline
            maxLength={500}
            returnKeyType="default"
            submitBehavior="newline"
            scrollEnabled={shouldScroll}
            underlineColorAndroid="transparent"
            onContentSizeChange={({ nativeEvent }) => {
              if (value.length === 0) {
                setContentHeight(minInputHeight);
                return;
              }
              const nextHeight = Math.ceil(nativeEvent.contentSize.height);
              setContentHeight(nextHeight);
            }}
            style={[styles.input, { height: inputHeight }]}
          />
        </View>

        <View
          testID="chat-composer-toolbar"
          pointerEvents={isExpanded ? "auto" : "box-none"}
          style={[styles.toolbar, isExpanded ? null : styles.toolbarCompact]}
        >
          <View
            onLayout={(event) => {
              const nextWidth = Math.ceil(event.nativeEvent.layout.width);
              if (nextWidth > 0 && nextWidth !== leftToolbarWidth) {
                setLeftToolbarWidth(nextWidth);
              }
            }}
            style={styles.toolbarGroup}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                isMenuOpen ? "Đóng menu chức năng" : "Mở menu chức năng"
              }
              accessibilityState={{ expanded: isMenuOpen }}
              onPress={() => {
                animateLayout(reduceMotion);
                setMenuOpen(!isMenuOpen);
              }}
              style={({ pressed }) => [
                styles.button,
                activeEffect(pressed, "pressedScale"),
              ]}
            >
              <ThemedText
                style={[styles.plus, isMenuOpen ? styles.plusOpen : null]}
              >
                +
              </ThemedText>
            </Pressable>
          </View>

          <View
            onLayout={(event) => {
              const nextWidth = Math.ceil(event.nativeEvent.layout.width);
              if (nextWidth > 0 && nextWidth !== rightToolbarWidth) {
                setRightToolbarWidth(nextWidth);
              }
            }}
            style={styles.toolbarGroup}
          >
            {canSend ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Gửi tin nhắn"
                onPress={handleSend}
                style={({ pressed }) => [
                  styles.button,
                  activeEffect(pressed, "pressedScale"),
                ]}
              >
                <View style={styles.primaryCircle}>
                  <AppIcon
                    icon={<Send />}
                    size={19}
                    color={Colors.light.surface}
                  />
                </View>
              </Pressable>
            ) : (
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Tìm kiếm trong cuộc trò chuyện"
                  onPress={handleUtilityPress}
                  style={({ pressed }) => [
                    styles.button,
                    activeEffect(pressed, "pressedScale"),
                  ]}
                >
                  <AppIcon
                    icon={<Search />}
                    size={20}
                    color={Colors.light.text}
                  />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Nhập bằng giọng nói"
                  onPress={handleUtilityPress}
                  style={({ pressed }) => [
                    styles.button,
                    activeEffect(pressed, "pressedScale"),
                  ]}
                >
                  <AppIcon
                    icon={<Microphone />}
                    size={21}
                    color={Colors.light.text}
                  />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Bắt đầu hội thoại giọng nói"
                  onPress={handleUtilityPress}
                  style={({ pressed }) => [
                    styles.button,
                    activeEffect(pressed, "pressedScale"),
                  ]}
                >
                  <View style={styles.primaryCircle}>
                    <AppIcon
                      icon={<Sound />}
                      size={21}
                      color={Colors.light.surface}
                    />
                  </View>
                </Pressable>
              </>
            )}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 8,
  },
  previewBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.light.backgroundElement,
    borderRadius: radii.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  replyAccent: {
    width: 3,
    alignSelf: "stretch",
    borderRadius: 2,
    backgroundColor: Colors.light.primary,
  },
  previewTextWrap: {
    flex: 1,
    gap: 2,
  },
  previewTitle: {
    color: Colors.light.primary,
    fontWeight: "700",
  },
  previewSubtitle: {
    color: Colors.light.textSecondary,
  },
  previewCloseButton: {
    minWidth: 32,
    minHeight: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  imagePreviewRow: {
    flexDirection: "row",
  },
  imagePreviewWrap: {
    position: "relative",
  },
  imagePreview: {
    width: 64,
    height: 64,
    borderRadius: radii.md,
  },
  removeImageButton: {
    position: "absolute",
    top: -6,
    right: -6,
    backgroundColor: Colors.light.surface,
    borderRadius: 12,
  },
  composer: {
    position: "relative",
    padding: 6,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.text, 0.12),
    borderRadius: radii.xl,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  composerFocused: {
    borderColor: hexToRgba(Colors.light.primary, 0.35),
  },
  inputSlot: {
    minHeight: 44,
    justifyContent: "center",
  },
  inputSlotExpanded: {
    minHeight: 0,
    paddingHorizontal: 8,
    paddingTop: 6,
    paddingBottom: 4,
    justifyContent: "flex-start",
  },
  input: {
    color: Colors.light.text,
    fontFamily: fontFamilies.robotoRegular,
    fontSize: 16,
    lineHeight: BASE_LINE_HEIGHT,
    padding: 0,
    textAlignVertical: "top",
  },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 44,
  },
  toolbarCompact: {
    position: "absolute",
    left: 6,
    right: 6,
    bottom: 6,
  },
  toolbarGroup: {
    flexDirection: "row",
    alignItems: "center",
  },
  button: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
  },
  primaryCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.light.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  plus: {
    color: Colors.light.text,
    fontSize: 28,
    lineHeight: 30,
    fontFamily: fontFamilies.robotoRegular,
    fontWeight: "300",
  },
  plusOpen: {
    color: Colors.light.primary,
  },
  menu: {
    position: "absolute",
    left: 0,
    bottom: "100%",
    width: 244,
    marginBottom: 10,
    padding: 8,
    gap: 2,
    zIndex: 10,
    borderRadius: radii.xl,
    backgroundColor: hexToRgba(Colors.light.surface, 0.96),
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: hexToRgba(Colors.light.text, 0.1),
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 8,
  },
  menuItem: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 8,
    borderRadius: radii.lg,
  },
  menuIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.light.backgroundElement,
  },
  menuLabel: {
    flex: 1,
    color: Colors.light.text,
    fontSize: 16,
    fontWeight: "600",
  },
});
