import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Check, InfoCircle, X } from 'reicon-react-native';

import { getBranchLocationLabel } from '@/features/branch/constants/branch.constants';
import { BeltLabel } from '@/features/person/constants/person.constants';
import { getApiErrorMessage } from '@/infrastructure/http/httpError';
import { AppIcon } from '@/shared/ui/AppIcon';
import { BottomSheetWindow } from '@/shared/ui/BottomSheetWindow';
import { FloatingActionBar } from '@/shared/ui/FloatingActionBar';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { ThemedText } from '@/shared/ui/ThemedText';
import { useToast } from '@/shared/ui/Toast';
import { UserAvatar } from '@/shared/ui/UserAvatar';
import {
  activeEffect,
  colorPrimitives,
  Colors,
  fontFamilies,
  hexToRgba,
  radii,
  typography,
} from '@/theme';
import type { LeaveRequestSimpleResponse } from '../api/leave-request.dto';
import {
  formatDateDDMMYYYY,
  formatFullTimestamp,
  formatSessionTypeLabel,
  formatTimeRangeShort,
  formatWeekdayDate,
  getAdminLeaveStatusMeta,
  getReviewerDisplayName,
  isLeaveAlreadyProcessedError,
} from '../domain/adminLeaveRequest';
import {
  useApproveLeaveRequest,
  useLeaveRequestDetail,
  useRejectLeaveRequest,
} from '../queries/leaveRequestQueries';
import { LeaveRequestConfirmDialog } from './LeaveRequestConfirmDialog';

const FEEDBACK_SUGGESTIONS = [
  'Đồng ý',
  'Đồng ý cho học viên nghỉ và tập bù',
  'Lịch tập bù đã đủ sĩ số',
  'Vui lòng chọn buổi tập bù khác',
  'Cần bổ sung lý do cụ thể hơn',
] as const;

export interface LeaveRequestReviewSheetProps {
  item?: LeaveRequestSimpleResponse;
  onClose: () => void;
  onAlreadyProcessed: () => void;
}

export function LeaveRequestReviewSheet({
  item,
  onClose,
  onAlreadyProcessed,
}: LeaveRequestReviewSheetProps) {
  const toast = useToast();
  const detailQuery = useLeaveRequestDetail(item?.leaveRequestId);
  const approveMutation = useApproveLeaveRequest();
  const rejectMutation = useRejectLeaveRequest();
  const feedbackInputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const [reviewNote, setReviewNote] = useState('');
  const [confirmMode, setConfirmMode] = useState<'approve' | 'reject' | null>(null);

  const [prevLeaveRequestId, setPrevLeaveRequestId] = useState(item?.leaveRequestId);
  if (item?.leaveRequestId !== prevLeaveRequestId) {
    setPrevLeaveRequestId(item?.leaveRequestId);
    setReviewNote('');
    setConfirmMode(null);
  }

  const detail = detailQuery.data;
  const status = detail?.status ?? item?.status ?? 'PENDING';
  const isPending = status === 'PENDING';
  const isApproved = status === 'APPROVED';
  const isRejected = status === 'REJECTED';
  const isSubmitting = approveMutation.isPending || rejectMutation.isPending;

  const person = detail?.person ?? item?.person;
  const leaveSession = detail?.classSession ?? item?.classSession;
  const makeupSession = detail?.makeupClassSession ?? item?.makeupClassSession;
  const acceptForfeit = detail?.acceptForfeit ?? item?.acceptForfeit ?? false;
  const statusMeta = getAdminLeaveStatusMeta(status);

  const beltLabel = person?.currentBelt
    ? BeltLabel[person.currentBelt] || person.currentBelt
    : null;
  const courseOrPlanLabel =
    detail?.trainingPlanLabel || leaveSession?.course?.name || 'Khóa học';
  const leaveLocationLabel = getBranchLocationLabel(detail?.leaveLocationName);
  const makeupLocationLabel = getBranchLocationLabel(detail?.makeupLocationName);
  const makeupTypeLabel = formatSessionTypeLabel(detail?.makeupSessionType);

  const handleConfirm = async () => {
    if (!item || !confirmMode) return;
    const isApprove = confirmMode === 'approve';
    try {
      if (isApprove) {
        await approveMutation.mutateAsync({
          leaveRequestId: item.leaveRequestId,
          reviewNote,
        });
      } else {
        await rejectMutation.mutateAsync({
          leaveRequestId: item.leaveRequestId,
          reviewNote,
        });
      }
      setConfirmMode(null);
      setReviewNote('');
      onClose();
      toast.show({
        message: isApprove
          ? 'Đã phê duyệt đơn xin nghỉ.'
          : 'Đã từ chối đơn xin nghỉ.',
        variant: 'success',
      });
    } catch (error) {
      setConfirmMode(null);
      if (isLeaveAlreadyProcessedError(error)) {
        onClose();
        onAlreadyProcessed();
        toast.show({
          message: 'Đơn này đã được quản trị viên khác xử lý. Đang tải lại danh sách.',
          variant: 'warning',
        });
        return;
      }
      toast.show({
        message: getApiErrorMessage(
          error,
          isApprove
            ? 'Không thể phê duyệt đơn xin nghỉ.'
            : 'Không thể từ chối đơn xin nghỉ.',
        ),
        variant: 'error',
      });
    }
  };

  const handleFocusFeedback = () => {
    setConfirmMode(null);
    setTimeout(() => {
      feedbackInputRef.current?.focus();
    }, 120);
  };

  const footer = isPending ? (
    <FloatingActionBar
      placement="sheet"
      actions={[
        {
          key: 'reject-leave',
          label: 'Từ chối',
          requiresNetwork: true,
          variant: 'outline',
          flex: 1,
          disabled: isSubmitting,
          onPress: () => setConfirmMode('reject'),
        },
        {
          key: 'approve-leave',
          label: 'Phê duyệt',
          requiresNetwork: true,
          variant: 'primary',
          flex: 1.4,
          disabled: isSubmitting,
          onPress: () => setConfirmMode('approve'),
        },
      ]}
    />
  ) : (
    <FloatingActionBar
      placement="sheet"
      actions={[
        {
          key: 'close-leave-detail',
          label: 'Đóng',
          variant: 'primary',
          onPress: onClose,
        },
      ]}
    />
  );

  return (
    <BottomSheetWindow
      visible={Boolean(item)}
      title={isPending ? 'Xét duyệt đơn xin nghỉ' : 'Chi tiết đơn xin nghỉ'}
      scrollable
      keyboardAware={isPending}
      refreshEnabled={Boolean(item)}
      refreshing={detailQuery.isRefetching}
      onRefresh={() => void detailQuery.refetch()}
      onClose={() => {
        if (isSubmitting) return;
        setConfirmMode(null);
        onClose();
      }}
      footer={footer}
      overlay={
        <LeaveRequestConfirmDialog
          mode={confirmMode}
          studentName={person?.fullName ?? ''}
          leaveSession={leaveSession}
          makeupSession={makeupSession}
          hasReviewNote={Boolean(reviewNote.trim())}
          pending={isSubmitting}
          onCancel={() => setConfirmMode(null)}
          onFocusFeedback={handleFocusFeedback}
          onConfirm={() => void handleConfirm()}
        />
      }
    >
      {item ? (
        <View style={styles.container}>
          {!isPending ? (
            <View
              style={[
                styles.statusBanner,
                isApproved
                  ? styles.statusBannerApproved
                  : isRejected
                    ? styles.statusBannerRejected
                    : styles.statusBannerNeutral,
              ]}
            >
              <View
                style={[
                  styles.statusBannerIcon,
                  isApproved
                    ? styles.statusBannerIconApproved
                    : isRejected
                      ? styles.statusBannerIconRejected
                      : styles.statusBannerIconNeutral,
                ]}
              >
                <AppIcon
                  icon={isApproved ? <Check /> : <X />}
                  size={14}
                  color={Colors.light.surface}
                />
              </View>
              <View style={styles.statusBannerCopy}>
                <ThemedText
                  type="featureLabel"
                  style={[
                    styles.statusBannerTitle,
                    isApproved
                      ? styles.approvedText
                      : isRejected
                        ? styles.rejectedText
                        : styles.neutralText,
                  ]}
                >
                  {isApproved
                    ? 'Đã được phê duyệt'
                    : isRejected
                      ? 'Đã từ chối đơn'
                      : 'Đơn đã hủy'}
                </ThemedText>
                <ThemedText type="bodySmall" style={styles.statusBannerSub}>
                  {isApproved
                    ? makeupSession
                      ? 'Lịch tập đã được cập nhật'
                      : 'Buổi tập đã được xử lý theo đơn'
                    : 'Lịch tập ban đầu của học viên được giữ nguyên'}
                </ThemedText>
              </View>
            </View>
          ) : null}

          <View style={styles.studentRow}>
            <UserAvatar
              name={person?.fullName}
              imageUrl={person?.faceImagePath}
              gender={person?.gender}
              size={44}
            />
            <View style={styles.studentInfo}>
              <ThemedText type="title" style={styles.studentName} numberOfLines={1}>
                {person?.fullName ?? '—'}
              </ThemedText>
              <ThemedText type="bodySmall" style={styles.studentSub} numberOfLines={1}>
                {isPending
                  ? beltLabel
                    ? `Học viên · Đai ${beltLabel}`
                    : 'Học viên'
                  : courseOrPlanLabel}
              </ThemedText>
            </View>
            {isPending ? (
              <StatusBadge label={statusMeta.label} tone={statusMeta.tone} showDot />
            ) : null}
          </View>

          {isPending ? (
            <View style={styles.planBox}>
              <ThemedText type="bodySmall" style={styles.planCaption}>
                Khóa học / Gói học
              </ThemedText>
              <ThemedText type="featureLabel" style={styles.planValue}>
                {courseOrPlanLabel}
              </ThemedText>
            </View>
          ) : null}

          <View style={styles.section}>
            {isPending ? (
              <ThemedText type="featureLabel" style={styles.sectionTitle}>
                Thay đổi lịch tập
              </ThemedText>
            ) : null}

            {makeupSession ? (
              <View style={styles.scheduleCard}>
                <View style={styles.scheduleNodeRow}>
                  <View style={styles.nodeIconColumn}>
                    {isPending ? (
                      <View style={[styles.circleBadge, styles.leaveCircleBadge]}>
                        <AppIcon icon={<X />} size={12} color={Colors.light.primary} />
                      </View>
                    ) : (
                      <View style={[styles.solidDot, styles.leaveSolidDot]} />
                    )}
                    <View style={styles.nodeConnector} />
                  </View>
                  <View style={styles.nodeContent}>
                    <ThemedText type="caption" style={styles.leaveHeaderLabel}>
                      {isPending
                        ? 'BUỔI XIN NGHỈ'
                        : isApproved
                          ? 'Buổi nghỉ đã duyệt'
                          : 'Buổi xin nghỉ'}
                    </ThemedText>
                    <ThemedText type="title" style={styles.sessionTimeText}>
                      {formatTimeRangeShort(leaveSession?.startTime, leaveSession?.endTime)}
                      {!isPending && leaveSession?.sessionDate
                        ? ` · ${formatDateDDMMYYYY(leaveSession.sessionDate)}`
                        : ''}
                    </ThemedText>
                    {isPending ? (
                      <>
                        <ThemedText type="bodySmall" style={styles.sessionMetaText}>
                          {formatWeekdayDate(leaveSession?.sessionDate)}
                        </ThemedText>
                        <ThemedText type="bodySmall" style={styles.sessionMetaText}>
                          {leaveLocationLabel}
                        </ThemedText>
                      </>
                    ) : null}
                  </View>
                </View>

                <View style={styles.scheduleNodeRow}>
                  <View style={styles.nodeIconColumn}>
                    {isPending ? (
                      <View style={[styles.circleBadge, styles.makeupCircleBadge]}>
                        <AppIcon
                          icon={<Check />}
                          size={12}
                          color={colorPrimitives.green[700]}
                        />
                      </View>
                    ) : (
                      <View
                        style={[
                          styles.solidDot,
                          isRejected ? styles.mutedSolidDot : styles.makeupSolidDot,
                        ]}
                      />
                    )}
                  </View>
                  <View style={styles.nodeContent}>
                    <ThemedText
                      type="caption"
                      style={
                        isRejected
                          ? styles.mutedHeaderLabel
                          : styles.makeupHeaderLabel
                      }
                    >
                      {isPending
                        ? 'BUỔI TẬP BÙ ĐỀ XUẤT'
                        : isApproved
                          ? 'Buổi tập bù đã duyệt'
                          : 'Buổi tập bù đề xuất'}
                    </ThemedText>
                    <View style={styles.makeupTimeRow}>
                      <ThemedText type="title" style={styles.sessionTimeText}>
                        {formatTimeRangeShort(makeupSession.startTime, makeupSession.endTime)}
                        {!isPending && makeupSession.sessionDate
                          ? ` · ${formatDateDDMMYYYY(makeupSession.sessionDate)}`
                          : ''}
                      </ThemedText>
                      {isPending && makeupTypeLabel ? (
                        <View style={styles.sessionTypePill}>
                          <ThemedText type="caption" style={styles.sessionTypeText}>
                            {makeupTypeLabel}
                          </ThemedText>
                        </View>
                      ) : null}
                    </View>
                    {isPending ? (
                      <>
                        <ThemedText type="bodySmall" style={styles.sessionMetaText}>
                          {formatWeekdayDate(makeupSession.sessionDate)}
                        </ThemedText>
                        <ThemedText type="bodySmall" style={styles.sessionMetaText}>
                          {makeupLocationLabel}
                        </ThemedText>
                      </>
                    ) : null}
                  </View>
                </View>
              </View>
            ) : (
              <View style={styles.noMakeupContainer}>
                <View style={styles.singleLeaveCard}>
                  <View style={styles.leaveAccentBar} />
                  <View style={styles.singleLeaveBody}>
                    <ThemedText type="caption" style={styles.leaveHeaderLabel}>
                      BUỔI XIN NGHỈ
                    </ThemedText>
                    <ThemedText type="title" style={styles.sessionTimeText}>
                      {`${formatTimeRangeShort(leaveSession?.startTime, leaveSession?.endTime)} · ${formatDateDDMMYYYY(leaveSession?.sessionDate)}`}
                    </ThemedText>
                    <ThemedText type="bodySmall" style={styles.sessionMetaText}>
                      {leaveLocationLabel}
                    </ThemedText>
                  </View>
                </View>

                <View style={styles.forfeitNoticeBox}>
                  <View style={styles.forfeitNoticeHeader}>
                    <AppIcon
                      icon={<InfoCircle />}
                      size={16}
                      color={colorPrimitives.amber[700]}
                    />
                    <ThemedText type="featureLabel" style={styles.forfeitNoticeTitle}>
                      Không đăng ký tập bù
                    </ThemedText>
                  </View>
                  {acceptForfeit ? (
                    <ThemedText type="bodySmall" style={styles.forfeitNoticeBody}>
                      Phụ huynh đã chấp nhận không hoàn lại 01 buổi tập khi đơn được phê duyệt.
                    </ThemedText>
                  ) : null}
                </View>
              </View>
            )}
          </View>

          <View style={styles.section}>
            <ThemedText type="featureLabel" style={styles.sectionTitle}>
              Lý do xin nghỉ
            </ThemedText>
            {isPending ? (
              <View style={styles.reasonBox}>
                <ThemedText type="bodySmall" style={styles.reasonText}>
                  {detail?.reason ?? 'Đang tải lý do xin nghỉ...'}
                </ThemedText>
              </View>
            ) : (
              <ThemedText type="bodySmall" style={styles.reasonPlainText}>
                {detail?.reason ?? '—'}
              </ThemedText>
            )}
          </View>

          {!isPending ? (
            <>
              <View style={styles.sectionDivider} />
              <View style={styles.section}>
                <ThemedText type="featureLabel" style={styles.sectionTitle}>
                  Thông tin xét duyệt
                </ThemedText>
                <View style={styles.metaRow}>
                  <ThemedText type="bodySmall" style={styles.metaLabel}>
                    Người duyệt
                  </ThemedText>
                  <ThemedText type="bodySmall" style={styles.metaValue}>
                    {getReviewerDisplayName(detail?.reviewedByUser)}
                  </ThemedText>
                </View>
                <View style={styles.metaRow}>
                  <ThemedText type="bodySmall" style={styles.metaLabel}>
                    Thời điểm duyệt
                  </ThemedText>
                  <ThemedText type="bodySmall" style={styles.metaValue}>
                    {formatFullTimestamp(detail?.reviewedAt ?? item.reviewedAt)}
                  </ThemedText>
                </View>
              </View>
            </>
          ) : null}

          <View style={styles.section}>
            <View style={styles.feedbackHeader}>
              <ThemedText type="featureLabel" style={styles.sectionTitle}>
                Phản hồi của quản lý
              </ThemedText>
              {isPending ? (
                <ThemedText type="bodySmall" style={styles.optionalTag}>
                  Không bắt buộc
                </ThemedText>
              ) : null}
            </View>

            {isPending ? (
              <>
                <TextInput
                  ref={feedbackInputRef}
                  value={reviewNote}
                  onChangeText={setReviewNote}
                  editable={!isSubmitting}
                  multiline
                  maxLength={1000}
                  placeholder="Nhập phản hồi cho phụ huynh..."
                  placeholderTextColor={Colors.light.textSecondary}
                  textAlignVertical="top"
                  style={styles.feedbackInput}
                />
                <View style={styles.suggestionsRow}>
                  {FEEDBACK_SUGGESTIONS.map((suggestion) => {
                    const selected = reviewNote.trim() === suggestion;
                    return (
                      <Pressable
                        key={suggestion}
                        accessibilityRole="button"
                        accessibilityState={{ selected, disabled: isSubmitting }}
                        disabled={isSubmitting}
                        onPress={() => setReviewNote(selected ? '' : suggestion)}
                        style={({ pressed }) => [
                          styles.suggestionChip,
                          selected ? styles.suggestionChipSelected : null,
                          activeEffect(pressed, 'pressed'),
                        ]}
                      >
                        <ThemedText
                          type="bodySmall"
                          style={[
                            styles.suggestionText,
                            selected ? styles.suggestionTextSelected : null,
                          ]}
                        >
                          {suggestion}
                        </ThemedText>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            ) : (
              <View style={styles.reasonBox}>
                <ThemedText
                  type="bodySmall"
                  style={
                    detail?.reviewNote?.trim()
                      ? styles.reasonText
                      : styles.emptyFeedbackText
                  }
                >
                  {detail?.reviewNote?.trim() || 'Không có phản hồi.'}
                </ThemedText>
              </View>
            )}
          </View>
        </View>
      ) : null}
    </BottomSheetWindow>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 12,
    paddingBottom: 8,
    gap: 16,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: radii.md,
    borderCurve: 'continuous',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  statusBannerApproved: {
    backgroundColor: Colors.light.successSoft,
  },
  statusBannerRejected: {
    backgroundColor: Colors.light.errorSoft,
  },
  statusBannerNeutral: {
    backgroundColor: Colors.light.backgroundElement,
  },
  statusBannerIcon: {
    width: 24,
    height: 24,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBannerIconApproved: {
    backgroundColor: colorPrimitives.green[700],
  },
  statusBannerIconRejected: {
    backgroundColor: Colors.light.primary,
  },
  statusBannerIconNeutral: {
    backgroundColor: Colors.light.textSecondary,
  },
  statusBannerCopy: {
    flex: 1,
    gap: 1,
  },
  statusBannerTitle: {
    fontSize: 14,
    lineHeight: 19,
  },
  statusBannerSub: {
    fontSize: 12,
    lineHeight: 16,
    color: Colors.light.textSecondary,
  },
  approvedText: {
    color: colorPrimitives.green[700],
  },
  rejectedText: {
    color: Colors.light.primary,
  },
  neutralText: {
    color: Colors.light.textSecondary,
  },
  studentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  studentInfo: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  studentName: {
    fontSize: 16,
    lineHeight: 22,
    color: Colors.light.text,
  },
  studentSub: {
    fontSize: 13,
    lineHeight: 18,
    color: Colors.light.textSecondary,
  },
  planBox: {
    backgroundColor: Colors.light.backgroundElement,
    borderRadius: radii.md,
    borderCurve: 'continuous',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 2,
  },
  planCaption: {
    fontSize: 12,
    lineHeight: 16,
    color: Colors.light.textSecondary,
  },
  planValue: {
    fontSize: 14,
    lineHeight: 20,
    color: Colors.light.text,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    color: Colors.light.text,
  },
  scheduleCard: {
    backgroundColor: Colors.light.backgroundElement,
    borderRadius: radii.md,
    borderCurve: 'continuous',
    padding: 14,
    gap: 14,
  },
  scheduleNodeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  nodeIconColumn: {
    width: 22,
    alignItems: 'center',
  },
  circleBadge: {
    width: 22,
    height: 22,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  leaveCircleBadge: {
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.errorSoft,
  },
  makeupCircleBadge: {
    borderColor: colorPrimitives.green[700],
    backgroundColor: Colors.light.successSoft,
  },
  solidDot: {
    width: 10,
    height: 10,
    borderRadius: radii.pill,
    marginTop: 4,
  },
  leaveSolidDot: {
    backgroundColor: Colors.light.primary,
  },
  makeupSolidDot: {
    backgroundColor: colorPrimitives.green[700],
  },
  mutedSolidDot: {
    backgroundColor: Colors.light.textSecondary,
  },
  nodeConnector: {
    width: 1,
    height: 44,
    marginTop: 4,
    borderLeftWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.light.divider,
  },
  nodeContent: {
    flex: 1,
    gap: 2,
  },
  leaveHeaderLabel: {
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 0.4,
    color: Colors.light.primary,
  },
  makeupHeaderLabel: {
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 0.4,
    color: colorPrimitives.green[700],
  },
  mutedHeaderLabel: {
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 0.4,
    color: Colors.light.textSecondary,
  },
  makeupTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sessionTimeText: {
    fontSize: 16,
    lineHeight: 22,
    color: Colors.light.text,
    fontVariant: ['tabular-nums'],
  },
  sessionTypePill: {
    backgroundColor: Colors.light.successSoft,
    borderRadius: radii.sm,
    borderCurve: 'continuous',
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  sessionTypeText: {
    fontSize: 11,
    lineHeight: 15,
    color: colorPrimitives.green[700],
  },
  sessionMetaText: {
    fontSize: 13,
    lineHeight: 18,
    color: Colors.light.textSecondary,
  },
  noMakeupContainer: {
    gap: 10,
  },
  singleLeaveCard: {
    flexDirection: 'row',
    backgroundColor: Colors.light.backgroundElement,
    borderRadius: radii.md,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  leaveAccentBar: {
    width: 4,
    backgroundColor: Colors.light.primary,
  },
  singleLeaveBody: {
    flex: 1,
    padding: 14,
    gap: 3,
  },
  forfeitNoticeBox: {
    backgroundColor: Colors.light.warningSoft,
    borderRadius: radii.md,
    borderCurve: 'continuous',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 4,
  },
  forfeitNoticeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  forfeitNoticeTitle: {
    fontSize: 13,
    lineHeight: 18,
    color: colorPrimitives.amber[700],
  },
  forfeitNoticeBody: {
    fontSize: 13,
    lineHeight: 18,
    color: colorPrimitives.amber[700],
  },
  reasonBox: {
    backgroundColor: Colors.light.backgroundElement,
    borderRadius: radii.md,
    borderCurve: 'continuous',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  reasonText: {
    fontSize: 14,
    lineHeight: 20,
    color: Colors.light.text,
  },
  reasonPlainText: {
    fontSize: 14,
    lineHeight: 20,
    color: Colors.light.textSecondary,
  },
  emptyFeedbackText: {
    fontSize: 14,
    lineHeight: 20,
    color: Colors.light.textSecondary,
  },
  sectionDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  metaLabel: {
    fontSize: 13,
    lineHeight: 18,
    color: Colors.light.textSecondary,
  },
  metaValue: {
    fontSize: 13,
    lineHeight: 18,
    fontFamily: fontFamilies.robotoMedium,
    color: Colors.light.text,
    fontVariant: ['tabular-nums'],
  },
  feedbackHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  optionalTag: {
    fontSize: 12,
    lineHeight: 16,
    color: Colors.light.textSecondary,
  },
  feedbackInput: {
    minHeight: 88,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    borderRadius: radii.md,
    borderCurve: 'continuous',
    backgroundColor: Colors.light.surface,
    paddingHorizontal: 14,
    paddingVertical: 12,
    ...typography.bodySmall,
    color: Colors.light.text,
  },
  suggestionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  suggestionChip: {
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.backgroundElement,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  suggestionChipSelected: {
    borderColor: Colors.light.primary,
    backgroundColor: hexToRgba(Colors.light.primary, 0.08),
  },
  suggestionText: {
    fontSize: 12,
    lineHeight: 16,
    color: Colors.light.textSecondary,
  },
  suggestionTextSelected: {
    color: Colors.light.primary,
    fontFamily: fontFamilies.robotoMedium,
  },
});
