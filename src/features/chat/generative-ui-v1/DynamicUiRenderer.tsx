import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/ui/ThemedText';
import { Colors, radii, Spacing } from '@/theme';
import { adaptA2uiMessages } from './a2ui-adapter';
import type { InteractionEvent, UiNode } from './types';

type Props = {
  messages: Array<Record<string, unknown>>;
  messageId: string;
  onInteraction?: (event: InteractionEvent) => void;
};

export function DynamicUiRenderer({ messages, messageId, onInteraction }: Props) {
  const uiMessages = React.useMemo(
    () => adaptA2uiMessages(messages, messageId),
    [messages, messageId],
  );
  if (uiMessages.length === 0) return null;

  return (
    <View style={styles.root}>
      {uiMessages.map((uiMsg, mIdx) => (
        <View key={`${uiMsg.messageId}-${mIdx}`} style={styles.surface}>
          {uiMsg.content.map((node) => (
            <RenderNode
              key={node.id}
              node={node}
              messageId={messageId}
              onInteraction={onInteraction}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

function RenderNode({
  node,
  messageId,
  onInteraction,
}: {
  node: UiNode;
  messageId: string;
  onInteraction?: (event: InteractionEvent) => void;
}) {
  const props = node.props ?? {};
  const surfaceId = typeof props.__a2uiSurfaceId === 'string' ? props.__a2uiSurfaceId : undefined;
  const children = node.children ?? [];

  const renderChildren = () =>
    children.map((child) => (
      <RenderNode
        key={child.id}
        node={child}
        messageId={messageId}
        onInteraction={onInteraction}
      />
    ));

  const type = node.type;

  if (type === 'divider') {
    return <View style={styles.divider} />;
  }

  if (type === 'markdown' || type === 'code_block') {
    const text = String(props.text ?? props.content ?? props.label ?? props.title ?? '');
    if (!text) return null;
    return (
      <ThemedText type="bodySmall" style={styles.text}>
        {text}
      </ThemedText>
    );
  }

  if (type === 'badge') {
    const label = String(props.label ?? props.text ?? props.value ?? '');
    if (!label) return null;
    return (
      <View style={styles.badge}>
        <ThemedText type="caption" style={styles.badgeText}>
          {label}
        </ThemedText>
      </View>
    );
  }

  if (type === 'action_button' || type === 'link_button') {
    const label = String(props.label ?? props.text ?? props.title ?? 'Chọn');
    const actionName = String(props.__a2uiActionName ?? props.actionName ?? props.action ?? node.id);
    return (
      <Pressable
        style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        onPress={() =>
          onInteraction?.({
            messageId,
            surfaceId,
            componentId: node.id,
            componentType: node.type,
            eventType: 'click',
            value: null,
            actionName,
            userMessage:
              typeof props.__a2uiUserMessage === 'string'
                ? props.__a2uiUserMessage
                : typeof props.userMessage === 'string'
                  ? props.userMessage
                  : label,
            actionContext:
              typeof props.__a2uiActionContext === 'object' && props.__a2uiActionContext
                ? (props.__a2uiActionContext as Record<string, unknown>)
                : typeof props.context === 'object' && props.context
                  ? (props.context as Record<string, unknown>)
                  : undefined,
            submittedAt: new Date().toISOString(),
          })
        }
      >
        <ThemedText type="caption" style={styles.buttonText}>
          {label}
        </ThemedText>
      </Pressable>
    );
  }

  if (type === 'comparison_table' || type === 'data_table') {
    const columns = Array.isArray(props.columns) ? props.columns : [];
    const rows = Array.isArray(props.rows) ? props.rows : [];
    return (
      <View style={styles.table}>
        {columns.length > 0 && (
          <View style={styles.tableHeaderRow}>
            {columns.map((col, idx) => (
              <ThemedText key={idx} type="caption" style={styles.tableHeaderCell}>
                {typeof col === 'string' ? col : String((col as Record<string, unknown>)?.label ?? (col as Record<string, unknown>)?.key ?? '')}
              </ThemedText>
            ))}
          </View>
        )}
        {rows.map((row, rIdx) => {
          const cells = Array.isArray(row)
            ? row
            : typeof row === 'object' && row
              ? Object.values(row as Record<string, unknown>)
              : [row];
          return (
            <View key={rIdx} style={styles.tableRow}>
              {cells.map((cell, cIdx) => (
                <ThemedText key={cIdx} type="caption" style={styles.tableCell}>
                  {String(cell ?? '')}
                </ThemedText>
              ))}
            </View>
          );
        })}
      </View>
    );
  }

  if (type === 'button_group' || type === 'quick_replies') {
    return <View style={styles.row}>{renderChildren()}</View>;
  }

  const title = typeof props.title === 'string' ? props.title : undefined;
  const subtitle = typeof props.subtitle === 'string' ? props.subtitle : undefined;
  const isCard = type === 'info_card' || type === 'cta_card' || type === 'alert' || Boolean(title);

  return (
    <View style={isCard ? styles.card : styles.column}>
      {title ? (
        <ThemedText type="subtitle" style={styles.cardTitle}>
          {title}
        </ThemedText>
      ) : null}
      {subtitle ? (
        <ThemedText type="caption" style={styles.cardSubtitle}>
          {subtitle}
        </ThemedText>
      ) : null}
      {renderChildren()}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  surface: {
    gap: Spacing.one,
  },
  column: {
    gap: Spacing.one,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one,
    alignItems: 'center',
  },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: '#E2E4E9',
    padding: Spacing.two,
    gap: Spacing.one,
  },
  cardTitle: {
    fontWeight: '700',
    color: Colors.light.text,
  },
  cardSubtitle: {
    color: Colors.light.textSecondary,
  },
  heading: {
    fontWeight: '700',
    color: Colors.light.text,
  },
  text: {
    color: Colors.light.text,
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E4E9',
    marginVertical: Spacing.one,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#F3F4F6',
    borderRadius: radii.sm,
    paddingHorizontal: Spacing.one,
    paddingVertical: 2,
  },
  badgeText: {
    color: Colors.light.text,
    fontWeight: '600',
  },
  button: {
    backgroundColor: Colors.light.primary,
    borderRadius: radii.sm,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
  },
  buttonPressed: {
    opacity: 0.8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  table: {
    borderWidth: 1,
    borderColor: '#E2E4E9',
    borderRadius: radii.sm,
    overflow: 'hidden',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: '#F8F9FA',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E4E9',
    padding: Spacing.one,
    gap: Spacing.one,
  },
  tableHeaderCell: {
    flex: 1,
    fontWeight: '700',
    color: Colors.light.text,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F2F4',
    padding: Spacing.one,
    gap: Spacing.one,
  },
  tableCell: {
    flex: 1,
    color: Colors.light.text,
  },
});
