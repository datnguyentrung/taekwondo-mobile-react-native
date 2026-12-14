import { Image, Pressable, StyleSheet, View } from "react-native";
import { AlertCircle } from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { MarkdownText } from "@/shared/ui/MarkdownText";
import { ThemedText } from "@/shared/ui/ThemedText";
import {
  Colors,
  Spacing,
  activeEffect,
  effects,
  fontFamilies,
  hexToRgba,
  radii,
} from "@/theme";

import type { ChatMessage, ChatRenderItem } from "../domain/chat.types";
import type { DraftStore, DynamicUiRendererProps } from "../generative-ui/DynamicUiRenderer";
import { DynamicUiRenderer } from "../generative-ui/DynamicUiRenderer";
import type { Capabilities } from "../generative-ui/context";
import type { UiTheme } from "../generative-ui/primitives";

const TBOT_AVATAR = require("../../../../assets/images/chibi/avatar-chatbot.png");

type ChatMessageBubbleProps = {
  item: ChatRenderItem;
  peerName: string;
  isTimestampExpanded: boolean;
  onToggleTimestamp: (messageId: string) => void;
  onLongPress: (message: ChatMessage) => void;
  onRetry: (clientMessageId: string) => void;
  onInteraction?: DynamicUiRendererProps["onInteraction"];
  uiTheme?: Partial<UiTheme>;
  uiCapabilities?: Capabilities;
  uiStateStore?: DraftStore;
};

function UserMessage({
  item,
  isTimestampExpanded,
  onToggleTimestamp,
  onLongPress,
  onRetry,
}: Omit<
  ChatMessageBubbleProps,
  "peerName" | "onInteraction" | "uiTheme" | "uiCapabilities" | "uiStateStore"
>) {
  const { message, isClusterStart, isClusterEnd, receipt } = item;
  const reactions = message.reactions ?? [];

  return (
    <View style={[styles.row, styles.userRow]}>
      <View style={[styles.userColumn]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Tin nhắn từ bạn: ${message.text}`}
          accessibilityHint="Chạm để xem giờ gửi hoặc nhấn giữ để mở tùy chọn"
          onPress={() => onToggleTimestamp(message.id)}
          onLongPress={() => onLongPress(message)}
          delayLongPress={260}
          style={({ pressed }) => [
            styles.bubbleWrap,
            activeEffect(pressed, "pressed"),
          ]}
        >
          <View
            style={[
              styles.userBubble,
              {
                borderTopRightRadius: isClusterStart ? radii.xl : radii.sm,
                borderBottomRightRadius: isClusterEnd ? radii.xl : radii.sm,
              },
              message.isRecalled ? styles.recalledBubble : null,
            ]}
          >
            {message.replyTo && !message.isRecalled ? (
              <View style={[styles.replyBox, styles.userReplyBox]}>
                <ThemedText
                  type="caption"
                  numberOfLines={1}
                  style={[styles.replySender, styles.userReplyText]}
                >
                  {message.replyTo.senderName}
                </ThemedText>
                <ThemedText
                  type="caption"
                  numberOfLines={1}
                  style={[styles.replySnippet, styles.userReplyText]}
                >
                  {message.replyTo.snippet}
                </ThemedText>
              </View>
            ) : null}

            {message.imageUri && !message.isRecalled ? (
              <Image
                source={{ uri: message.imageUri }}
                style={styles.attachedImage}
                resizeMode="cover"
              />
            ) : null}

            {message.text ? (
              <ThemedText
                type="body"
                style={[
                  styles.userText,
                  message.isRecalled ? styles.recalledText : null,
                ]}
              >
                {message.text}
              </ThemedText>
            ) : null}
          </View>

          {reactions.length > 0 ? (
            <View style={[styles.reactionPill, styles.userReactionPill]}>
              <ThemedText type="caption" style={styles.reactionText}>
                {reactions.join(" ")}
              </ThemedText>
            </View>
          ) : null}
        </Pressable>

        {isTimestampExpanded || receipt ? (
          <View
            style={[
              styles.metaRow,
              styles.userMetaRow,
              reactions.length > 0 ? styles.metaWithReactions : null,
            ]}
          >
            {isTimestampExpanded ? (
              <ThemedText type="caption" style={styles.timestamp}>
                {message.timestamp}
              </ThemedText>
            ) : null}

            {receipt ? (
              receipt.isError ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Không gửi được, chạm để thử lại"
                  onPress={() => onRetry(message.clientMessageId)}
                  hitSlop={8}
                  style={({ pressed }) => [
                    styles.retryButton,
                    activeEffect(pressed, "pressed"),
                  ]}
                >
                  <AppIcon
                    icon={<AlertCircle />}
                    size={13}
                    color={Colors.light.error}
                  />
                  <ThemedText type="caption" style={styles.errorText}>
                    {receipt.label}
                  </ThemedText>
                </Pressable>
              ) : (
                <ThemedText type="caption" style={styles.statusText}>
                  {receipt.label}
                </ThemedText>
              )
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}

function AssistantMessage({
  item,
  peerName,
  isTimestampExpanded,
  onToggleTimestamp,
  onLongPress,
  onInteraction,
  uiTheme,
  uiCapabilities,
  uiStateStore,
}: Omit<ChatMessageBubbleProps, "onRetry">) {
  const { message, isClusterStart } = item;
  const reactions = message.reactions ?? [];
  const hasOrderedBlocks =
    !message.isRecalled &&
    Array.isArray(message.contentBlocks) &&
    message.contentBlocks.length > 0;

  return (
    <View style={styles.assistantContainer}>
      {isClusterStart ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Tin nhắn từ ${peerName}`}
          accessibilityHint="Chạm để xem giờ gửi hoặc nhấn giữ để mở tùy chọn"
          onPress={() => onToggleTimestamp(message.id)}
          onLongPress={() => onLongPress(message)}
          delayLongPress={260}
          style={styles.assistantHeader}
        >
          <Image
            source={TBOT_AVATAR}
            style={styles.assistantAvatar}
            resizeMode="cover"
          />
          <ThemedText type="bodySmall" style={styles.assistantName}>
            {peerName}
          </ThemedText>
        </Pressable>
      ) : null}

      <View style={styles.assistantContent}>
        {message.replyTo && !message.isRecalled ? (
          <View style={[styles.replyBox, styles.peerReplyBox]}>
            <ThemedText
              type="caption"
              numberOfLines={1}
              style={styles.replySender}
            >
              {message.replyTo.senderName}
            </ThemedText>
            <ThemedText
              type="caption"
              numberOfLines={1}
              style={styles.replySnippet}
            >
              {message.replyTo.snippet}
            </ThemedText>
          </View>
        ) : null}

        {message.imageUri && !message.isRecalled ? (
          <Image
            source={{ uri: message.imageUri }}
            style={styles.attachedImage}
            resizeMode="cover"
          />
        ) : null}

        {message.isRecalled ? (
          <ThemedText type="body" style={styles.recalledText}>
            {message.text}
          </ThemedText>
        ) : hasOrderedBlocks ? (
          // Render tuần tự từng block từ SSE `final`: `markdown` dùng MarkdownText, `a2ui` dùng DynamicUiRenderer kèm `uiStateStore` chống mất draft khi cuộn FlatList.
          <View style={styles.blocksStack}>
            {message.contentBlocks!.map((block, idx) =>
              block.type === "markdown" ? (
                block.text.trim() ? (
                  <View key={`${message.id}-md-${idx}`}>
                    <MarkdownText baseColor={Colors.light.text}>
                      {block.text}
                    </MarkdownText>
                  </View>
                ) : null
              ) : (
                <DynamicUiRenderer
                  key={`${message.id}-a2ui-${idx}`}
                  messages={block.messages}
                  messageId={message.id}
                  onInteraction={onInteraction}
                  theme={uiTheme}
                  capabilities={uiCapabilities}
                  stateStore={uiStateStore}
                />
              ),
            )}
          </View>
        ) : message.text ? (
          <View>
            <MarkdownText baseColor={Colors.light.text}>
              {message.text}
            </MarkdownText>
          </View>
        ) : null}

        {reactions.length > 0 ? (
          <View style={[styles.reactionPillInline]}>
            <ThemedText type="caption" style={styles.reactionText}>
              {reactions.join(" ")}
            </ThemedText>
          </View>
        ) : null}

        {isTimestampExpanded ? (
          <View style={[styles.metaRow, styles.peerMetaRow]}>
            <ThemedText type="caption" style={styles.timestamp}>
              {message.timestamp}
            </ThemedText>
          </View>
        ) : null}
      </View>
    </View>
  );
}

export function ChatMessageBubble(props: ChatMessageBubbleProps) {
  const { item } = props;
  const { message, isClusterEnd, showTimeSeparator } = item;
  const isUser = message.sender === "user";

  return (
    <View
      style={[
        styles.wrapper,
        isClusterEnd ? styles.clusterEndGap : styles.inClusterGap,
      ]}
    >
      {showTimeSeparator ? (
        <View style={styles.timeSeparator}>
          <ThemedText type="caption" style={styles.timeSeparatorText}>
            {message.timestamp}
          </ThemedText>
        </View>
      ) : null}

      {isUser ? (
        <UserMessage
          item={item}
          isTimestampExpanded={props.isTimestampExpanded}
          onToggleTimestamp={props.onToggleTimestamp}
          onLongPress={props.onLongPress}
          onRetry={props.onRetry}
        />
      ) : (
        <AssistantMessage
          item={item}
          peerName={props.peerName}
          isTimestampExpanded={props.isTimestampExpanded}
          onToggleTimestamp={props.onToggleTimestamp}
          onLongPress={props.onLongPress}
          onInteraction={props.onInteraction}
          uiTheme={props.uiTheme}
          uiCapabilities={props.uiCapabilities}
          uiStateStore={props.uiStateStore}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: "100%",
  },
  inClusterGap: {
    marginBottom: 12,
  },
  clusterEndGap: {
    marginBottom: Spacing.four,
  },
  timeSeparator: {
    alignItems: "center",
    marginTop: 4,
    marginBottom: 14,
  },
  timeSeparatorText: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500",
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  userRow: {
    justifyContent: "flex-end",
  },
  userColumn: {
    maxWidth: "83%",
    alignItems: "flex-end",
    gap: 4,
  },
  bubbleWrap: {
    position: "relative",
  },
  userBubble: {
    backgroundColor: Colors.light.primary,
    borderRadius: radii.xl,
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 6,
  },
  recalledBubble: {
    backgroundColor: Colors.light.backgroundElement,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.light.divider,
  },
  userText: {
    color: Colors.light.surface,
    fontFamily: fontFamilies.robotoRegular,
    fontSize: 16,
    lineHeight: 24,
  },
  recalledText: {
    color: Colors.light.textSecondary,
    fontStyle: "italic",
    fontSize: 15,
    lineHeight: 22,
  },
  assistantContainer: {
    width: "100%",
    minWidth: 0,
    backgroundColor: "transparent",
    gap: 8,
  },
  assistantHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-start",
  },
  assistantAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.light.backgroundElement,
  },
  assistantName: {
    color: Colors.light.text,
    fontFamily: fontFamilies.robotoSemiBold,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
  },
  assistantContent: {
    width: "100%",
    minWidth: 0,
    backgroundColor: "transparent",
    gap: 12,
  },
  blocksStack: {
    width: "100%",
    minWidth: 0,
    gap: 14,
  },
  replyBox: {
    borderLeftWidth: 2.5,
    paddingLeft: 8,
    paddingVertical: 2,
    borderRadius: radii.sm,
  },
  userReplyBox: {
    borderLeftColor: hexToRgba(Colors.light.surface, 0.75),
    backgroundColor: hexToRgba(Colors.light.surface, 0.14),
    paddingRight: 8,
  },
  peerReplyBox: {
    borderLeftColor: Colors.light.primary,
    backgroundColor: hexToRgba(Colors.light.primary, 0.06),
    paddingRight: 8,
  },
  replySender: {
    fontWeight: "700",
    color: Colors.light.primary,
  },
  replySnippet: {
    color: Colors.light.textSecondary,
  },
  userReplyText: {
    color: Colors.light.surface,
  },
  attachedImage: {
    width: 196,
    height: 148,
    borderRadius: radii.md,
  },
  reactionPill: {
    position: "absolute",
    bottom: -10,
    backgroundColor: Colors.light.surface,
    borderRadius: radii.pill,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.light.divider,
    ...effects.soft,
  },
  reactionPillInline: {
    alignSelf: "flex-start",
    backgroundColor: Colors.light.surface,
    borderRadius: radii.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.light.divider,
  },
  userReactionPill: {
    left: 10,
  },
  reactionText: {
    fontSize: 12,
    lineHeight: 16,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 2,
  },
  metaWithReactions: {
    marginTop: 10,
  },
  userMetaRow: {
    justifyContent: "flex-end",
  },
  peerMetaRow: {
    justifyContent: "flex-start",
  },
  timestamp: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    lineHeight: 16,
  },
  statusText: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500",
  },
  retryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 2,
  },
  errorText: {
    color: Colors.light.error,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600",
  },
});
