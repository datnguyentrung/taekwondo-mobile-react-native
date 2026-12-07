import { Pressable, StyleSheet, View } from 'react-native';
import { ChevronRight, InfoCircle } from 'reicon-react-native';

import { AppIcon } from '@/shared/ui/AppIcon';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { ThemedText } from '@/shared/ui/ThemedText';
import { UserAvatar } from '@/shared/ui/UserAvatar';
import {
  activeEffect,
  colorPrimitives,
  Colors,
  effects,
  fontFamilies,
  radii,
} from '@/theme';
import type { LeaveRequestSimpleResponse } from '../api/leave-request.dto';
import {
  formatDateDDMMYYYY,
  formatShortTimestamp,
  formatTimeRangeShort,
  getAdminLeaveStatusMeta,
} from '../domain/adminLeaveRequest';

export interface LeaveRequestCardProps {
  item: LeaveRequestSimpleResponse;
  onPress: (item: LeaveRequestSimpleResponse) => void;
}

export function LeaveRequestCard({ item, onPress }: LeaveRequestCardProps) {
  const statusMeta = getAdminLeaveStatusMeta(item.status);
  const isPending = item.status === 'PENDING';
  const isApproved = item.status === 'APPROVED';
  const isRejectedOrCancelled = item.status === 'REJECTED' || item.status === 'CANCELLED';

  const leaveTime = formatTimeRangeShort(
    item.classSession?.startTime,
    item.classSession?.endTime,
  );
  const leaveDate = formatDateDDMMYYYY(item.classSession?.sessionDate);
  const leaveLine = leaveTime && leaveDate ? `${leaveTime} · ${leaveDate}` : leaveDate || '—';

  const makeup = item.makeupClassSession;
  const makeupTime = makeup ? formatTimeRangeShort(makeup.startTime, makeup.endTime) : '';
  const makeupDate = makeup ? formatDateDDMMYYYY(makeup.sessionDate) : '';
  const makeupLine = makeupTime && makeupDate ? `${makeupTime} · ${makeupDate}` : makeupDate || '—';

  const timestampLabel = isPending
    ? `Gửi lúc ${formatShortTimestamp(item.createdAt)}`
    : `Xử lý lúc ${formatShortTimestamp(item.reviewedAt ?? item.createdAt)}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Đơn xin nghỉ của ${item.person.fullName}, ${statusMeta.label}`}
      onPress={() => onPress(item)}
      style={({ pressed }) => [
        styles.card,
        activeEffect(pressed, 'pressedScale'),
      ]}
    >
      <View style={styles.headerRow}>
        <UserAvatar
          name={item.person.fullName}
          imageUrl={item.person.faceImagePath}
          gender={item.person.gender}
          size={42}
        />
        <View style={styles.headerText}>
          <ThemedText type="featureLabel" numberOfLines={1} style={styles.studentName}>
            {item.person.fullName}
          </ThemedText>
          <ThemedText type="bodySmall" numberOfLines={1} style={styles.courseSubtitle}>
            {item.classSession?.course?.name ?? 'Khóa học'}
          </ThemedText>
        </View>
        <StatusBadge label={statusMeta.label} tone={statusMeta.tone} showDot />
      </View>

      <View style={styles.divider} />

      <View style={styles.timelineSection}>
        <View style={styles.timelineRow}>
          <View style={styles.dotColumn}>
            <View style={[styles.dot, styles.leaveDot]} />
            {makeup ? <View style={styles.dashedConnector} /> : null}
          </View>
          <ThemedText type="bodySmall" style={styles.timelineLabel}>
            Nghỉ
          </ThemedText>
          <ThemedText type="bodySmall" style={styles.timelineValue}>
            {leaveLine}
          </ThemedText>
        </View>

        {makeup ? (
          <View style={styles.timelineRow}>
            <View style={styles.dotColumn}>
              <View
                style={[
                  styles.dot,
                  isRejectedOrCancelled ? styles.mutedDot : styles.makeupDot,
                ]}
              />
            </View>
            <ThemedText type="bodySmall" style={styles.timelineLabel}>
              Bù
            </ThemedText>
            <ThemedText type="bodySmall" style={styles.timelineValue}>
              {makeupLine}
            </ThemedText>
          </View>
        ) : isPending || isApproved ? (
          <View style={styles.forfeitBanner}>
            {isPending ? (
              <AppIcon
                icon={<InfoCircle />}
                size={15}
                color={colorPrimitives.amber[700]}
              />
            ) : null}
            <ThemedText type="bodySmall" style={styles.forfeitBannerText}>
              Không tập bù · Mất 1 buổi
            </ThemedText>
          </View>
        ) : (
          <View style={styles.noMakeupBanner}>
            <ThemedText type="bodySmall" style={styles.noMakeupBannerText}>
              Không đề xuất tập bù
            </ThemedText>
          </View>
        )}
      </View>

      <View style={styles.divider} />

      <View style={styles.footerRow}>
        <ThemedText type="bodySmall" style={styles.timestampText}>
          {timestampLabel}
        </ThemedText>
        <View style={styles.ctaRow}>
          <ThemedText
            type="featureLabel"
            style={isPending ? styles.ctaPrimaryText : styles.ctaMutedText}
          >
            {isPending ? 'Xét duyệt' : 'Chi tiết'}
          </ThemedText>
          <AppIcon
            icon={<ChevronRight />}
            size={15}
            color={isPending ? Colors.light.primary : Colors.light.textSecondary}
          />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderCurve: 'continuous',
    padding: 16,
    gap: 12,
    ...effects.soft,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  studentName: {
    fontSize: 15,
    lineHeight: 20,
    color: Colors.light.text,
  },
  courseSubtitle: {
    fontSize: 13,
    lineHeight: 18,
    color: Colors.light.textSecondary,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
  },
  timelineSection: {
    gap: 8,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dotColumn: {
    width: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radii.pill,
  },
  leaveDot: {
    backgroundColor: Colors.light.primary,
  },
  makeupDot: {
    backgroundColor: Colors.light.success,
  },
  mutedDot: {
    backgroundColor: Colors.light.textSecondary,
  },
  dashedConnector: {
    position: 'absolute',
    top: 10,
    width: 1,
    height: 16,
    borderLeftWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.light.divider,
  },
  timelineLabel: {
    width: 34,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.light.textSecondary,
  },
  timelineValue: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    fontFamily: fontFamilies.robotoMedium,
    color: Colors.light.text,
    fontVariant: ['tabular-nums'],
  },
  forfeitBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.light.warningSoft,
    borderRadius: radii.md,
    borderCurve: 'continuous',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  forfeitBannerText: {
    fontSize: 13,
    lineHeight: 18,
    fontFamily: fontFamilies.robotoMedium,
    color: colorPrimitives.amber[700],
  },
  noMakeupBanner: {
    backgroundColor: Colors.light.backgroundElement,
    borderRadius: radii.md,
    borderCurve: 'continuous',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  noMakeupBannerText: {
    fontSize: 13,
    lineHeight: 18,
    color: Colors.light.textSecondary,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  timestampText: {
    fontSize: 12,
    lineHeight: 16,
    color: Colors.light.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  ctaPrimaryText: {
    fontSize: 13,
    lineHeight: 18,
    color: Colors.light.primary,
  },
  ctaMutedText: {
    fontSize: 13,
    lineHeight: 18,
    color: Colors.light.textSecondary,
  },
});
