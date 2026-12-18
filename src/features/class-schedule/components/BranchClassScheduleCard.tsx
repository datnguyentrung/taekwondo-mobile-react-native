import { Pressable, StyleSheet, View } from 'react-native';
import { Bullhorn, ChevronRight, Clock, Location } from 'reicon-react-native';

import { BranchLocationLabel } from '@/features/branch/constants/branch.constants';
import { AppIcon } from '@/shared/ui/AppIcon';
import { ThemedText } from '@/shared/ui/ThemedText';
import { activeEffect, Colors, effects, radii } from '@/theme';
import type { ClassScheduleResponse } from '../api/class-schedule.dto';
import {
  formatScheduleDuration,
  formatScheduleTime,
  getScheduleDurationMinutes,
  getWeekdayShortCode,
} from '../domain/branchClassSchedule.domain';

export interface BranchClassScheduleCardProps {
  schedule: ClassScheduleResponse;
  /** Show branch name and location on Row 3 (e.g., for multi-branch schedule lists). */
  showBranchInfo?: boolean;
  onPress?: () => void;
  /** Present only when the host confirmed announcement access for this row. */
  onAnnouncePress?: () => void;
}

/**
 * Displays a class schedule card with weekday code badge, time range, status pill,
 * computed duration, and optional context-aware branch info.
 */
export function BranchClassScheduleCard({
  schedule,
  showBranchInfo = false,
  onPress,
  onAnnouncePress,
}: BranchClassScheduleCardProps) {
  const isActive = schedule.status === 'ACTIVE';
  const weekdayCode = getWeekdayShortCode(schedule.weekday);
  const isWeekdayValid = weekdayCode !== '--';

  const start = formatScheduleTime(schedule.startTime);
  const end = formatScheduleTime(schedule.endTime);
  const hasCompleteTime = Boolean(start && end);
  const diffMinutes = hasCompleteTime
    ? getScheduleDurationMinutes(start, end)
    : null;

  const boxBackground = !isWeekdayValid
    ? '#EAECF0'
    : isActive
      ? '#FEE4E2'
      : '#EAECF0';
  const boxTextColor = !isWeekdayValid
    ? '#667085'
    : isActive
      ? '#B42318'
      : '#667085';

  const badgeBackground = isActive ? '#D1FADF' : '#F2F4F7';
  const badgeDotColor = isActive ? '#12B76A' : '#98A2B3';
  const badgeTextColor = isActive ? '#027A48' : '#667085';
  const durationColor = isActive ? '#475467' : '#98A2B3';

  const branchLocationSuffix = schedule.branch?.branchLocation
    ? ` · ${BranchLocationLabel[schedule.branch.branchLocation]}`
    : '';

  const content = (
    <>
      <View style={[styles.weekdayBox, { backgroundColor: boxBackground }]}>
        <ThemedText
          type="featureLabel"
          style={[styles.weekdayCodeText, { color: boxTextColor }]}
        >
          {weekdayCode}
        </ThemedText>
      </View>

      <View style={styles.middleColumn}>
        <View style={styles.rowOne}>
          {hasCompleteTime ? (
            <ThemedText
              type="subtitle"
              style={[
                styles.timeText,
                isActive ? styles.timeTextActive : styles.timeTextInactive,
              ]}
              numberOfLines={1}
            >
              {`${start} - ${end}`}
            </ThemedText>
          ) : (
            <ThemedText
              type="bodySmall"
              style={styles.missingTimeText}
              numberOfLines={1}
            >
              Chưa thiết lập giờ
            </ThemedText>
          )}

          <View style={[styles.statusBadge, { backgroundColor: badgeBackground }]}>
            <View
              style={[styles.statusDot, { backgroundColor: badgeDotColor }]}
            />
            <ThemedText
              type="caption"
              style={[styles.statusText, { color: badgeTextColor }]}
              numberOfLines={1}
            >
              {isActive ? 'Đang mở' : 'Tạm dừng'}
            </ThemedText>
          </View>
        </View>

        {diffMinutes !== null && diffMinutes > 0 ? (
          <View style={styles.metaRow}>
            <AppIcon icon={<Clock />} size={15} color={durationColor} />
            <ThemedText
              type="bodySmall"
              style={[styles.metaText, { color: durationColor }]}
              numberOfLines={1}
            >
              {formatScheduleDuration(diffMinutes)}
            </ThemedText>
          </View>
        ) : null}

        {showBranchInfo && schedule.branch?.name ? (
          <View style={styles.metaRow}>
            <AppIcon icon={<Location />} size={15} color="#667085" />
            <ThemedText
              type="bodySmall"
              style={[styles.metaText, styles.branchMetaText]}
              numberOfLines={1}
            >
              {`${schedule.branch.name}${branchLocationSuffix}`}
            </ThemedText>
          </View>
        ) : null}
      </View>

      {onAnnouncePress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Gửi thông báo cho khung giờ ${weekdayCode}`}
          hitSlop={4}
          onPress={onAnnouncePress}
          style={({ pressed }) => [styles.announce, activeEffect(pressed, 'pressedHighlight')]}
        >
          <AppIcon icon={<Bullhorn />} size={22} color={Colors.light.primary} />
        </Pressable>
      ) : null}
      <AppIcon
        icon={<ChevronRight />}
        size={18}
        color={Colors.light.textSecondary}
      />
    </>
  );

  if (!onPress) {
    return <View style={styles.card}>{content}</View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Khung giờ ${weekdayCode}${hasCompleteTime ? ` ${start} - ${end}` : ''}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        activeEffect(pressed, 'pressedHighlight'),
      ]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: radii.md,
    backgroundColor: Colors.light.surface,
    ...effects.soft,
  },
  announce: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekdayBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekdayCodeText: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 18,
  },
  middleColumn: {
    flex: 1,
    gap: 6,
  },
  rowOne: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  timeText: {
    fontSize: 16,
    lineHeight: 22,
    fontVariant: ['tabular-nums'],
  },
  timeTextActive: {
    color: '#101828',
    fontWeight: '700',
  },
  timeTextInactive: {
    color: '#667085',
    fontWeight: '600',
  },
  missingTimeText: {
    color: '#98A2B3',
    fontSize: 14,
    fontWeight: '500',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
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
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  branchMetaText: {
    color: '#667085',
  },
});
