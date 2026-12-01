import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/shared/ui/ThemedText';
import { Colors, radii, spacing } from '@/theme';
import { buildSurfaces } from './a2ui-adapter';
import type { A2uiComponent, InteractionEvent } from './types';

type Props = {
  messages: Array<Record<string, unknown>>;
  messageId: string;
  onInteraction?: (event: InteractionEvent) => void;
};

export function DynamicUiRenderer({ messages, messageId, onInteraction }: Props) {
  const surfaces = React.useMemo(() => buildSurfaces(messages), [messages]);
  if (surfaces.length === 0) return null;

  return (
    <View style={styles.root}>
      {surfaces.map((surface) => {
        const rootComp = surface.components.get(surface.rootId);
        if (!rootComp) return null;
        return (
          <View key={surface.surfaceId} style={styles.surface}>
            <RenderNode
              component={rootComp}
              components={surface.components}
              surfaceId={surface.surfaceId}
              messageId={messageId}
              onInteraction={onInteraction}
            />
          </View>
        );
      })}
    </View>
  );
}

function RenderNode({
  component,
  components,
  surfaceId,
  messageId,
  onInteraction,
}: {
  component: A2uiComponent;
  components: Map<string, A2uiComponent>;
  surfaceId: string;
  messageId: string;
  onInteraction?: (event: InteractionEvent) => void;
}) {
  const props = component.props ?? {};
  const children = (component.children ?? [])
    .map((id) => components.get(id))
    .filter((c): c is A2uiComponent => Boolean(c));

  const renderChildren = () =>
    children.map((child) => (
      <RenderNode
        key={child.id}
        component={child}
        components={components}
        surfaceId={surfaceId}
        messageId={messageId}
        onInteraction={onInteraction}
      />
    ));

  const type = component.type;

  if (type === 'Divider' || type === 'HorizontalRule') {
    return <View style={styles.divider} />;
  }

  if (type === 'Heading' || type === 'Title' || type === 'Text' || type === 'Paragraph' || type === 'Caption') {
    const text = String(props.text ?? props.content ?? props.label ?? props.title ?? '');
    if (!text) return null;
    const isHeading = type === 'Heading' || type === 'Title';
    return (
      <ThemedText
        type={isHeading ? 'subtitle' : 'bodySmall'}
        style={isHeading ? styles.heading : styles.text}
      >
        {text}
      </ThemedText>
    );
  }

  if (type === 'Badge' || type === 'Tag' || type === 'Chip' || type === 'StatusPill') {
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

  if (type === 'Button' || type === 'ActionButton' || type === 'QuickReply') {
    const label = String(props.label ?? props.text ?? props.title ?? 'Chọn');
    const actionName = String(props.actionName ?? props.action ?? component.id);
    return (
      <Pressable
        style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        onPress={() =>
          onInteraction?.({
            messageId,
            surfaceId,
            componentId: component.id,
            eventType: 'click',
            actionName,
            userMessage: typeof props.userMessage === 'string' ? props.userMessage : label,
            actionContext: typeof props.context === 'object' && props.context ? (props.context as Record<string, unknown>) : undefined,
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

  if (type === 'Table' || type === 'ComparisonTable' || type === 'DataTable') {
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

  if (type === 'Row' || type === 'HStack' || type === 'ButtonGroup' || type === 'ActionRow') {
    return <View style={styles.row}>{renderChildren()}</View>;
  }

  const title = typeof props.title === 'string' ? props.title : undefined;
  const subtitle = typeof props.subtitle === 'string' ? props.subtitle : undefined;
  const isCard = type === 'Card' || type === 'InfoCard' || type === 'Callout' || type === 'Banner' || Boolean(title);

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
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  surface: {
    gap: spacing.xs,
  },
  column: {
    gap: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    alignItems: 'center',
  },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: '#E2E4E9',
    padding: spacing.sm,
    gap: spacing.xs,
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
    marginVertical: spacing.xs,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#F3F4F6',
    borderRadius: radii.sm,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
  },
  badgeText: {
    color: Colors.light.text,
    fontWeight: '600',
  },
  button: {
    backgroundColor: Colors.light.primary,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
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
    padding: spacing.xs,
    gap: spacing.xs,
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
    padding: spacing.xs,
    gap: spacing.xs,
  },
  tableCell: {
    flex: 1,
    color: Colors.light.text,
  },
});
