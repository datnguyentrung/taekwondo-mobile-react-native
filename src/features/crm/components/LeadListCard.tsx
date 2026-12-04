import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { Call, Clock, InfoCircle, Profile } from 'reicon-react-native';

import { AppIcon } from '@/shared/ui/AppIcon';
import { ThemedText } from '@/shared/ui/ThemedText';
import { activeEffect, Colors } from '@/theme';
import type { LeadListItem } from '../api/crm.api';
import {
  getLeadAssigneeDisplay,
  getLeadSourceLabel,
  getLeadStatusBadge,
  getLeadTimestampDisplay,
} from '../domain/leadList.domain';

export interface LeadListCardProps {
  lead: LeadListItem;
  onPress: () => void;
}

/**
 * Two-region CRM card displaying lead identity, status, source, assignee, and follow-up timing.
 */
export function LeadListCard({ lead, onPress }: LeadListCardProps) {
  const statusBadge = getLeadStatusBadge(lead.status);
  const isClosed = statusBadge.isClosed;
  const sourceLabel = getLeadSourceLabel(lead.acquisitionSource);
  const assignee = getLeadAssigneeDisplay(
    lead.assignedUserId,
    lead.assignedUserName,
  );
  const timestamp = getLeadTimestampDisplay(lead.nextFollowUpAt, lead.createdAt);
  const hasPhone = Boolean(lead.phoneNumber?.trim());

  const nameColor = isClosed ? '#667085' : '#101828';
  const phoneColor = isClosed ? '#98A2B3' : '#344054';
  const phoneIconColor = isClosed ? '#98A2B3' : '#667085';
  const tagTextColor = isClosed ? '#98A2B3' : '#475467';
  const assigneeTextColor = isClosed
    ? '#98A2B3'
    : assignee.tone === 'assigned'
      ? '#344054'
      : assignee.tone === 'assignedMuted'
        ? '#475467'
        : '#667085';
  const assigneeIconColor = isClosed
    ? '#98A2B3'
    : assignee.tone === 'unassigned'
      ? '#98A2B3'
      : '#667085';

  const timestampColor = isClosed
    ? '#98A2B3'
    : timestamp.tone === 'overdue'
      ? '#B42318'
      : timestamp.tone === 'upcoming'
        ? '#175CD3'
        : '#667085';
  const timestampIconColor = isClosed
    ? '#98A2B3'
    : timestamp.tone === 'overdue'
      ? '#B42318'
      : timestamp.tone === 'upcoming'
        ? '#175CD3'
        : '#98A2B3';

  const handleCallPress = (e: { stopPropagation?: () => void }) => {
    e.stopPropagation?.();
    const cleaned = lead.phoneNumber?.replace(/\s+/g, '');
    if (cleaned) {
      void Linking.openURL(`tel:${cleaned}`);
    }
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Xem chi tiết ghi danh ${lead.fullName}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        activeEffect(pressed, 'pressedHighlight'),
      ]}
    >
      {/* Top Region: Customer Info */}
      <View style={styles.topRegion}>
        <View style={styles.rowBetween}>
          <View style={styles.leftFlex}>
            <ThemedText
              type="subtitle"
              style={[styles.fullName, { color: nameColor }]}
              numberOfLines={1}
            >
              {lead.fullName}
            </ThemedText>
          </View>
          <View
            style={[
              styles.statusPill,
              { backgroundColor: statusBadge.backgroundColor },
            ]}
          >
            <View
              style={[
                styles.statusDot,
                { backgroundColor: statusBadge.dotColor },
              ]}
            />
            <ThemedText
              type="caption"
              style={[styles.statusText, { color: statusBadge.textColor }]}
              numberOfLines={1}
            >
              {statusBadge.label}
            </ThemedText>
          </View>
        </View>

        <View style={styles.rowBetween}>
          <View style={styles.leftFlex}>
            {hasPhone ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Gọi ${lead.phoneNumber}`}
                onPress={handleCallPress}
                hitSlop={6}
                style={styles.inlineIconRow}
              >
                <AppIcon icon={<Call />} size={15} color={phoneIconColor} />
                <ThemedText
                  type="bodySmall"
                  style={[styles.phoneText, { color: phoneColor }]}
                  numberOfLines={1}
                >
                  {lead.phoneNumber}
                </ThemedText>
              </Pressable>
            ) : (
              <View style={styles.inlineIconRow}>
                <AppIcon icon={<InfoCircle />} size={15} color="#B54708" />
                <ThemedText
                  type="bodySmall"
                  style={styles.missingPhoneText}
                  numberOfLines={1}
                >
                  Chưa có SĐT
                </ThemedText>
              </View>
            )}
          </View>

          {sourceLabel ? (
            <View style={styles.sourceTag}>
              <ThemedText
                type="caption"
                style={[styles.sourceText, { color: tagTextColor }]}
                numberOfLines={1}
              >
                {sourceLabel}
              </ThemedText>
            </View>
          ) : null}
        </View>
      </View>

      {/* Divider */}
      <View style={styles.divider} />

      {/* Bottom Region: Care Info */}
      <View style={styles.rowBetween}>
        <View style={styles.leftFlex}>
          <View style={styles.inlineIconRow}>
            <AppIcon icon={<Profile />} size={14} color={assigneeIconColor} />
            <ThemedText
              type="caption"
              style={[
                styles.footerText,
                {
                  color: assigneeTextColor,
                  fontWeight: assignee.tone === 'assigned' ? '500' : '400',
                },
              ]}
              numberOfLines={1}
            >
              {assignee.text}
            </ThemedText>
          </View>
        </View>

        <View style={[styles.inlineIconRow, styles.rightShrink]}>
          <AppIcon icon={<Clock />} size={14} color={timestampIconColor} />
          <ThemedText
            type="caption"
            style={[
              styles.footerText,
              {
                color: timestampColor,
                fontWeight: timestamp.tone === 'normal' ? '400' : '500',
              },
            ]}
            numberOfLines={1}
          >
            {timestamp.text}
          </ThemedText>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#EAECF0',
    paddingVertical: 14,
    paddingHorizontal: 16,
    shadowColor: '#101828',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  topRegion: {
    gap: 8,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  leftFlex: {
    flex: 1,
    minWidth: 0,
  },
  rightShrink: {
    flexShrink: 0,
  },
  inlineIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  fullName: {
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
  },
  statusPill: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
  },
  phoneText: {
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
    fontVariant: ['tabular-nums'],
  },
  missingPhoneText: {
    fontSize: 14,
    fontWeight: '500',
    fontStyle: 'italic',
    color: '#B54708',
    lineHeight: 20,
  },
  sourceTag: {
    flexShrink: 0,
    backgroundColor: '#F2F4F7',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
  },
  sourceText: {
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 16,
  },
  divider: {
    height: 1,
    backgroundColor: '#F2F4F7',
    marginVertical: 10,
  },
  footerText: {
    fontSize: 13,
    lineHeight: 18,
  },
});
