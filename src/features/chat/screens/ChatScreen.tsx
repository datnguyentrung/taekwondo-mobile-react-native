import { useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Keyboard, StyleSheet, View } from "react-native";
import {
  KeyboardStickyView,
  useReanimatedKeyboardAnimation,
} from "react-native-keyboard-controller";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Refresh } from "reicon-react-native";

import { DefaultHeaderActions } from "@/routes/navigation/components/DefaultHeaderActions";
import { HeaderActionButton } from "@/routes/navigation/components/HeaderActionButton";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { Colors } from "@/theme";

import { ChatComposerBar } from "../components/ChatComposerBar";
import { ChatHeroBanner } from "../components/ChatHeroBanner";
import { ChatMessageActionSheet } from "../components/ChatMessageActionSheet";
import { ChatMessageBubble } from "../components/ChatMessageBubble";
import { ChatMessageInfoSheet } from "../components/ChatMessageInfoSheet";
import { ChatQuickActionChips } from "../components/ChatQuickActionChips";
import { ChatTypingIndicator } from "../components/ChatTypingIndicator";
import { TemplateSurfaceSheet } from "../components/TemplateSurfaceSheet";
import { createChatUiCapabilities } from "../components/chatCapabilities";
import type { ChatRenderItem } from "../domain/chat.types";
import { createUiTheme } from "../generative-ui/primitives";
import { useChatSession } from "../hooks/useChatSession";

export function ChatScreen({
  peerId = "tbot",
  peerName,
}: {
  peerId?: string;
  peerName?: string;
}) {
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<ChatRenderItem>>(null);
  const [composerFocused, setComposerFocused] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { height: keyboardHeight, progress: keyboardProgress } =
    useReanimatedKeyboardAnimation();
  const closedBottomOffset = Math.max(insets.bottom, 8);

  const keyboardSpacerStyle = useAnimatedStyle(() => {
    const keyboardShift = Math.max(0, -keyboardHeight.value);
    return {
      height:
        keyboardProgress.value === 0
          ? closedBottomOffset
          : Math.max(closedBottomOffset, keyboardShift),
    };
  }, [closedBottomOffset]);

  const {
    peer,
    messages,
    renderItems,
    expandedTimestampIds,
    toggleTimestamp,
    draftText,
    setDraftText,
    pendingImageUri,
    clearPendingImage,
    replyingTo,
    cancelReply,
    isPeerTyping,
    peerStatusMessage,
    showQuickActions,
    toggleQuickActions,
    selectedMessage,
    openMessageActions,
    closeMessageActions,
    infoMessage,
    openMessageInfo,
    closeMessageInfo,
    sendMessage,
    retryMessage,
    sendQuickAction,
    pickImageAttachment,
    toggleReaction,
    startReply,
    copyMessage,
    forwardMessage,
    reportMessage,
    recallMessage,
    resetConversation,
    handleInteraction,
    activeTemplate,
    closeActiveTemplate,
    draftStore,
  } = useChatSession(peerId, peerName);

  const uiTheme = useMemo(() => createUiTheme(Colors.light, false), []);
  const uiCapabilities = useMemo(() => createChatUiCapabilities(), []);

  // Auto-show initial quick actions when the conversation is empty & idle;
  // after messages exist, respect explicit user toggles from the "+" menu.
  const shouldShowQuickActions =
    showQuickActions &&
    (messages.length > 0 || (!composerFocused && !draftText.trim()));

  useEffect(() => {
    if (renderItems.length === 0 && !isPeerTyping) return;
    const timer = setTimeout(() => {
      listRef.current?.scrollToEnd({ animated: true });
    }, 80);
    return () => clearTimeout(timer);
  }, [isPeerTyping, renderItems.length]);

  useEffect(() => {
    const sub = Keyboard.addListener("keyboardDidShow", () => {
      if (renderItems.length === 0) return;
      listRef.current?.scrollToEnd({ animated: true });
    });
    return () => sub.remove();
  }, [renderItems.length]);

  return (
    <StackScreenLayout
      title={peer.name}
      scrollEnabled={false}
      refreshEnabled={false}
      rightActions={
        <>
          <HeaderActionButton
            icon={<Refresh />}
            label="Làm mới cuộc trò chuyện"
            onPress={resetConversation}
            testID="chat-reset-button"
          />
          <DefaultHeaderActions />
        </>
      }
      contentContainerStyle={styles.screenContent}
    >
      <View style={styles.flex}>
        {/* Danh sách tin nhắn realtime (`renderItems`), mỗi item render qua ChatMessageBubble (Markdown + A2UI). */}
        <FlatList
          ref={listRef}
          data={renderItems}
          keyExtractor={(item) => item.message.clientMessageId}
          renderItem={({ item }) => (
            <ChatMessageBubble
              item={item}
              peerName={peer.name}
              isTimestampExpanded={Boolean(
                expandedTimestampIds[item.message.id],
              )}
              onToggleTimestamp={toggleTimestamp}
              onLongPress={openMessageActions}
              onRetry={retryMessage}
              onInteraction={handleInteraction}
              uiTheme={uiTheme}
              uiCapabilities={uiCapabilities}
              uiStateStore={draftStore}
            />
          )}
          ListHeaderComponent={
            <ChatHeroBanner peerName={peer.name} peerSubtitle={peer.subtitle} />
          }
          // Typing indicator ở cuối danh sách, hiển thị `peerStatusMessage` cập nhật realtime từ SSE event `status`.
          ListFooterComponent={
            isPeerTyping ? (
              <ChatTypingIndicator
                peerName={peer.name}
                statusMessage={peerStatusMessage}
              />
            ) : undefined
          }
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onTouchStart={() => {
            if (isMenuOpen) setIsMenuOpen(false);
          }}
          contentContainerStyle={styles.listContent}
          style={styles.list}
        />

        <Animated.View style={keyboardSpacerStyle} />

        <KeyboardStickyView
          offset={{ closed: -closedBottomOffset, opened: 0 }}
          style={styles.bottomDock}
        >
          <ChatQuickActionChips
            visible={shouldShowQuickActions}
            onSelect={sendQuickAction}
          />
          {/* Thanh nhập liệu văn bản và đính kèm ảnh gửi qua `/chat/stream` hoặc `/chat/upload/stream`. */}
          <ChatComposerBar
            peerName={peer.name}
            value={draftText}
            onChangeText={setDraftText}
            onSend={() => sendMessage()}
            onPickImage={() => void pickImageAttachment()}
            onToggleQuickActions={toggleQuickActions}
            showQuickActions={showQuickActions}
            pendingImageUri={pendingImageUri}
            onClearPendingImage={clearPendingImage}
            replyingTo={replyingTo}
            onCancelReply={cancelReply}
            onFocusChange={setComposerFocused}
            isMenuOpen={isMenuOpen}
            onMenuOpenChange={setIsMenuOpen}
          />
        </KeyboardStickyView>
      </View>

      <ChatMessageActionSheet
        message={selectedMessage}
        onClose={closeMessageActions}
        onReact={toggleReaction}
        onReply={startReply}
        onCopy={(msg) => void copyMessage(msg)}
        onForward={forwardMessage}
        onInfo={openMessageInfo}
        onRecall={recallMessage}
        onReport={reportMessage}
      />

      <ChatMessageInfoSheet
        message={infoMessage}
        onClose={closeMessageInfo}
      />

      {/* Sheet hiển thị biểu mẫu A2UI cục bộ (`UI_LOCAL` action) được tải từ TemplateCache hoặc API `/a2ui/templates`. */}
      <TemplateSurfaceSheet
        visible={Boolean(activeTemplate)}
        bundle={activeTemplate?.bundle ?? null}
        messages={activeTemplate?.messages ?? []}
        onInteraction={handleInteraction}
        onClose={closeActiveTemplate}
        capabilities={uiCapabilities}
        stateStore={draftStore}
      />
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  list: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 20,
  },
  bottomDock: {
    backgroundColor: Colors.light.background,
  },
});
