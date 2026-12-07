import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Check, X } from 'reicon-react-native';

import { AppIcon } from '@/shared/ui/AppIcon';
import { ThemedText } from '@/shared/ui/ThemedText';
import {
  activeEffect,
  colorPrimitives,
  Colors,
  fontFamilies,
  radii,
} from '@/theme';
import {
  formatDateDDMMYYYY,
  formatTimeShort,
} from '../domain/adminLeaveRequest';

export interface LeaveRequestConfirmSession {
  sessionDate?: string | null;
  startTime?: string | null;
}

export interface LeaveRequestConfirmDialogProps {
  mode: 'approve' | 'reject' | null;
  studentName: string;
  leaveSession?: LeaveRequestConfirmSession | null;
  makeupSession?: LeaveRequestConfirmSession | null;
  hasReviewNote: boolean;
  pending: boolean;
  onCancel: () => void;
  onFocusFeedback: () => void;
  onConfirm: () => void;
}

function formatCompactSession(session?: LeaveRequestConfirmSession | null): string {
  if (!session) return '—';
  const time = formatTimeShort(session.startTime);
  const date = formatDateDDMMYYYY(session.sessionDate);
  if (time && date) return `${time} · ${date}`;
  return date || time || '—';
}

export function LeaveRequestConfirmDialog({
  mode,
  studentName,
  leaveSession,
  makeupSession,
  hasReviewNote,
  pending,
  onCancel,
  onFocusFeedback,
  onConfirm,
}: LeaveRequestConfirmDialogProps) {
  if (!mode) return null;

  const isApprove = mode === 'approve';
  const showRejectWarning = !isApprove && !hasReviewNote;

  return (
    <View style={styles.overlay} pointerEvents="auto">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Đóng xác nhận"
        style={StyleSheet.absoluteFill}
        onPress={pending ? undefined : onCancel}
      />
      <View style={styles.card} accessibilityViewIsModal accessibilityRole="alert">
        <View
          style={[
            styles.iconCircle,
            isApprove ? styles.approveIconCircle : styles.rejectIconCircle,
          ]}
        >
          <AppIcon
            icon={isApprove ? <Check /> : <X />}
            size={24}
            color={isApprove ? colorPrimitives.green[700] : Colors.light.primary}
          />
        </View>

        <ThemedText type="subtitle" style={styles.title}>
          {isApprove ? 'Phê duyệt đơn?' : 'Từ chối đơn xin nghỉ?'}
        </ThemedText>

        <ThemedText type="bodySmall" style={styles.studentName}>
          {studentName}
        </ThemedText>

        {isApprove ? (
          <>
            <View style={styles.summaryBox}>
              <View style={styles.summaryRow}>
                <ThemedText type="bodySmall" style={styles.leaveRowLabel}>
                  Nghỉ
                </ThemedText>
                <ThemedText type="bodySmall" style={styles.summaryValue}>
                  {formatCompactSession(leaveSession)}
                </ThemedText>
              </View>
              <View style={styles.summaryDivider} />
              {makeupSession ? (
                <View style={styles.summaryRow}>
                  <ThemedText type="bodySmall" style={styles.makeupRowLabel}>
                    Tập bù
                  </ThemedText>
                  <ThemedText type="bodySmall" style={styles.summaryValue}>
                    {formatCompactSession(makeupSession)}
                  </ThemedText>
                </View>
              ) : (
                <View style={styles.summaryRow}>
                  <ThemedText type="bodySmall" style={styles.forfeitRowLabel}>
                    Quyền lợi
                  </ThemedText>
                  <ThemedText type="bodySmall" style={styles.summaryValue}>
                    Không hoàn lại 01 buổi tập
                  </ThemedText>
                </View>
              )}
            </View>
            <ThemedText type="bodySmall" style={styles.helperText}>
              Lịch tập của học viên sẽ được cập nhật sau khi phê duyệt thành công.
            </ThemedText>
          </>
        ) : (
          <>
            <ThemedText type="bodySmall" style={styles.helperText}>
              Lịch tập ban đầu của học viên sẽ được giữ nguyên.
            </ThemedText>
            {showRejectWarning ? (
              <View style={styles.warningBox}>
                <ThemedText type="bodySmall" style={styles.warningTitle}>
                  Bạn chưa nhập lý do từ chối.
                </ThemedText>
                <ThemedText type="bodySmall" style={styles.warningBody}>
                  Nên bổ sung phản hồi cho phụ huynh.
                </ThemedText>
              </View>
            ) : null}
          </>
        )}

        <View style={styles.actionsRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: pending }}
            disabled={pending}
            onPress={showRejectWarning ? onFocusFeedback : onCancel}
            style={({ pressed }) => [
              styles.secondaryButton,
              activeEffect(pressed, 'pressed'),
            ]}
          >
            <ThemedText type="featureLabel" style={styles.secondaryButtonText}>
              {showRejectWarning ? 'Nhập phản hồi' : 'Quay lại'}
            </ThemedText>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ busy: pending, disabled: pending }}
            disabled={pending}
            onPress={onConfirm}
            style={({ pressed }) => [
              styles.confirmButton,
              activeEffect(pressed, 'pressedScale'),
            ]}
          >
            {pending ? (
              <ActivityIndicator color={Colors.light.surface} />
            ) : (
              <ThemedText type="featureLabel" style={styles.confirmButtonText}>
                {isApprove ? 'Xác nhận duyệt' : 'Xác nhận từ chối'}
              </ThemedText>
            )}
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(20, 20, 23, 0.54)',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    alignSelf: 'center',
    borderRadius: radii.xl,
    borderCurve: 'continuous',
    backgroundColor: Colors.light.surface,
    padding: 20,
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  approveIconCircle: {
    backgroundColor: Colors.light.successSoft,
  },
  rejectIconCircle: {
    backgroundColor: Colors.light.errorSoft,
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    color: Colors.light.text,
    textAlign: 'center',
  },
  studentName: {
    color: Colors.light.textSecondary,
    textAlign: 'center',
  },
  summaryBox: {
    width: '100%',
    borderRadius: radii.md,
    borderCurve: 'continuous',
    backgroundColor: Colors.light.backgroundElement,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  summaryDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
  },
  leaveRowLabel: {
    fontSize: 13,
    lineHeight: 18,
    fontFamily: fontFamilies.robotoMedium,
    color: Colors.light.primary,
  },
  makeupRowLabel: {
    fontSize: 13,
    lineHeight: 18,
    fontFamily: fontFamilies.robotoMedium,
    color: colorPrimitives.green[700],
  },
  forfeitRowLabel: {
    fontSize: 13,
    lineHeight: 18,
    fontFamily: fontFamilies.robotoMedium,
    color: colorPrimitives.amber[700],
  },
  summaryValue: {
    fontSize: 13,
    lineHeight: 18,
    fontFamily: fontFamilies.robotoMedium,
    color: Colors.light.text,
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
    textAlign: 'right',
  },
  helperText: {
    fontSize: 13,
    lineHeight: 18,
    color: Colors.light.textSecondary,
    textAlign: 'center',
  },
  warningBox: {
    width: '100%',
    borderRadius: radii.md,
    borderCurve: 'continuous',
    backgroundColor: Colors.light.warningSoft,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 2,
  },
  warningTitle: {
    fontSize: 13,
    lineHeight: 18,
    fontFamily: fontFamilies.robotoSemiBold,
    color: colorPrimitives.amber[700],
    textAlign: 'center',
  },
  warningBody: {
    fontSize: 13,
    lineHeight: 18,
    color: colorPrimitives.amber[700],
    textAlign: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 10,
    marginTop: 4,
  },
  secondaryButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: radii.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: Colors.light.divider,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  secondaryButtonText: {
    fontSize: 14,
    lineHeight: 18,
    color: Colors.light.text,
  },
  confirmButton: {
    flex: 1.25,
    minHeight: 46,
    borderRadius: radii.md,
    borderCurve: 'continuous',
    backgroundColor: Colors.light.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  confirmButtonText: {
    fontSize: 14,
    lineHeight: 18,
    color: Colors.light.surface,
  },
});
