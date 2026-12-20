import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
import { LeaveRequestDetailSkeleton } from "../components/LeaveRequestSkeletons";
import { KeyboardStickyView } from "react-native-keyboard-controller";
import { Check, ChevronRight, InfoCircle, Plus, X } from "reicon-react-native";

import {
  selectCurrentPersonId,
  useAuthStore,
} from "@/features/authentication/store/auth.store";
import { getBranchLocationLabel } from "@/features/branch/constants/branch.constants";
import {
  BeltLabel,
  PersonStatusLabel,
} from "@/features/person/constants/person.constants";
import { usePerson } from "@/features/person/queries/personQueries";
import type { StudentSummaryView } from "@/features/student-commerce/types";
import { asHref } from "@/features/student-commerce/utils/studentCommerceUtils";
import { StudentProfileSummaryCard } from "@/features/student/components/StudentProfileSummaryCard";
import { getApiErrorMessage } from "@/infrastructure/http/httpError";
import { useScreenRefresh } from "@/infrastructure/query/useScreenRefresh";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AppIcon } from "@/shared/ui/AppIcon";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import {
  activeEffect,
  colorPrimitives,
  Colors,
  fontFamilies,
  hexToRgba,
  radii,
  typography,
} from "@/theme";
import type { MakeupOption } from "../api/leave-request.dto";
import { ForfeitSessionDialog } from "../components/ForfeitSessionDialog";
import { MakeupSessionPickerSheet } from "../components/MakeupSessionPickerSheet";
import {
  formatLeaveDeadlineMessage,
  isLeaveRequestExpired,
} from "../domain/leaveDeadline";
import {
  useCreateLeaveRequest,
  useMakeupOptions,
} from "../queries/leaveRequestQueries";

export interface StudentLeaveRequestScreenProps {
  personId?: string;
  classSessionId?: string;
  courseName?: string;
  sessionDate?: string;
  startTime?: string;
  endTime?: string;
  locationName?: string;
}

const WEEKDAY_UPPER = [
  "CHỦ NHẬT",
  "THỨ HAI",
  "THỨ BA",
  "THỨ TƯ",
  "THỨ NĂM",
  "THỨ SÁU",
  "THỨ BẢY",
] as const;

const WEEKDAY_LOWER = [
  "Chủ nhật",
  "Thứ hai",
  "Thứ ba",
  "Thứ tư",
  "Thứ năm",
  "Thứ sáu",
  "Thứ bảy",
] as const;

function parseIsoDateParts(isoDate?: string) {
  if (!isoDate) return null;
  const parts = isoDate.slice(0, 10).split("-");
  if (parts.length !== 3) return null;
  const date = new Date(
    Number(parts[0]),
    Number(parts[1]) - 1,
    Number(parts[2]),
  );
  return {
    dayPadded: parts[2],
    formatted: `${parts[2]}/${parts[1]}/${parts[0]}`,
    weekdayUpper: WEEKDAY_UPPER[date.getDay()] ?? "",
    weekdayLower: WEEKDAY_LOWER[date.getDay()] ?? "",
  };
}

function formatTimeRange(start?: string, end?: string): string {
  const fmt = (t?: string) => (t ? t.split(":").slice(0, 2).join(":") : "");
  if (!start || !end) return "";
  return `${fmt(start)} – ${fmt(end)}`;
}

export function StudentLeaveRequestScreen({
  personId: paramPersonId,
  classSessionId,
  courseName,
  sessionDate,
  startTime,
  endTime,
  locationName,
}: StudentLeaveRequestScreenProps) {
  const router = useRouter();
  const toast = useToast();
  const activePersonId = useAuthStore(selectCurrentPersonId);
  const resolvedPersonId = paramPersonId ?? activePersonId ?? undefined;

  const personQuery = usePerson(resolvedPersonId);
  const makeupQuery = useMakeupOptions(resolvedPersonId, classSessionId);
  const createLeave = useCreateLeaveRequest();
  const { refreshing, onRefresh } = useScreenRefresh([
    personQuery,
    makeupQuery,
  ]);

  const [selectedMakeup, setSelectedMakeup] = useState<
    MakeupOption | undefined
  >();
  const [reason, setReason] = useState("");
  const [isReasonFocused, setIsReasonFocused] = useState(false);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [forfeitVisible, setForfeitVisible] = useState(false);

  const person = personQuery.data;
  const student = useMemo<StudentSummaryView | null>(() => {
    if (!person) return null;
    return {
      personId: person.personId,
      personCode:
        person.personCode || person.personId.substring(0, 8).toUpperCase(),
      fullName: person.fullName,
      birthDate: person.birthDate,
      beltLabel:
        BeltLabel[person.currentBelt] || person.currentBelt || "Chưa có đai",
      statusLabel:
        PersonStatusLabel[person.status] || person.status || "Đang hoạt động",
      faceImagePath: person.faceImagePath,
      gender: person.gender,
    };
  }, [person]);
  const leaveDateInfo = useMemo(
    () => parseIsoDateParts(sessionDate),
    [sessionDate],
  );
  const makeupDateInfo = useMemo(
    () => parseIsoDateParts(selectedMakeup?.sessionDate),
    [selectedMakeup?.sessionDate],
  );

  const trainingPlanLabel =
    // makeupQuery.data?.trainingPlanLabel ||
    makeupQuery.data
      ? `${makeupQuery.data.durationMonths} tháng`
      : courseName || "Đang tải gói học...";

  const isExpired = sessionDate ? isLeaveRequestExpired(sessionDate) : false;
  const canSubmit = Boolean(
    resolvedPersonId && classSessionId && reason.trim() && !isExpired,
  );

  const submitRequest = async (acceptForfeit: boolean) => {
    if (!resolvedPersonId || !classSessionId) return;
    if (sessionDate && isLeaveRequestExpired(sessionDate)) {
      toast.show({
        message: formatLeaveDeadlineMessage(sessionDate),
        variant: "warning",
      });
      return;
    }
    try {
      const created = await createLeave.mutateAsync({
        personId: resolvedPersonId,
        classSessionId,
        purpose: "MAKEUP",
        makeupClassSessionId: selectedMakeup?.classSessionId ?? null,
        acceptForfeit,
        reason: reason.trim(),
      });
      setForfeitVisible(false);
      toast.show({
        message: "Đã gửi đơn xin nghỉ phép.",
        variant: "success",
      });
      router.replace(
        asHref(`/account/leave-requests/${created.leaveRequestId}`),
      );
    } catch (error) {
      setForfeitVisible(false);
      toast.show({
        message: getApiErrorMessage(error, "Không thể gửi đơn xin nghỉ phép."),
        variant: "error",
      });
    }
  };

  const handlePrimaryPress = () => {
    if (!reason.trim()) {
      toast.show({
        message: "Vui lòng nhập lý do xin nghỉ.",
        variant: "warning",
      });
      return;
    }
    if (!selectedMakeup) {
      setForfeitVisible(true);
      return;
    }
    void submitRequest(false);
  };

  if (!resolvedPersonId || !classSessionId) {
    return (
      <StackScreenLayout
        title="Xin nghỉ phép"
        contentContainerStyle={styles.center}
      >
        <ThemedText type="bodySmall" style={styles.secondaryText}>
          Thiếu thông tin buổi tập để tạo đơn xin nghỉ phép.
        </ThemedText>
      </StackScreenLayout>
    );
  }

  return (
    <>
      <StackScreenLayout
        title="Xin nghỉ phép"
        keyboardAware
        keyboardBottomOffset={160}
        refreshing={refreshing}
        onRefresh={onRefresh}
        floatingContent={
          <KeyboardStickyView
            offset={{ closed: 0, opened: 0 }}
            style={styles.stickyDock}
          >
            <FloatingActionBar
              placement="screen"
              containerStyle={styles.dockedActionBar}
              includeBottomSafeArea={!isReasonFocused}
              minBottomInset={isReasonFocused ? 8 : 16}
              actions={[
                {
                  key: "submit-leave",
                  label: "Gửi đơn xin nghỉ",
                  requiresNetwork: true,
                  variant: "primary",
                  loading: createLeave.isPending,
                  disabled: !canSubmit,
                  onPress: handlePrimaryPress,
                },
              ]}
            />
          </KeyboardStickyView>
        }
      >
        <View style={styles.content}>
          {personQuery.isLoading ? (
            <LeaveRequestDetailSkeleton />
          ) : student ? (
            <StudentProfileSummaryCard
              student={student}
              avatarUrl={student.faceImagePath}
            />
          ) : null}

          {!selectedMakeup ? (
            <>
              <View style={styles.sectionBlock}>
                <ThemedText type="title" style={styles.blackText}>
                  Buổi tập xin nghỉ
                </ThemedText>
                <View style={styles.cleanCard}>
                  <View style={styles.sessionTopRow}>
                    <View style={styles.dateBadge}>
                      <ThemedText style={styles.dateBadgeWeekday}>
                        {leaveDateInfo?.weekdayUpper ?? ""}
                      </ThemedText>
                      <ThemedText style={styles.dateBadgeDay}>
                        {leaveDateInfo?.dayPadded ?? "--"}
                      </ThemedText>
                    </View>
                    <View style={styles.sessionMeta}>
                      <ThemedText
                        type="title"
                        numberOfLines={1}
                        style={styles.blackText}
                      >
                        {courseName ||
                          makeupQuery.data?.courseName ||
                          "Buổi tập"}
                      </ThemedText>
                      <ThemedText type="bodySmall" style={styles.blackText}>
                        {formatTimeRange(startTime, endTime)}
                        {leaveDateInfo ? ` · ${leaveDateInfo.formatted}` : ""}
                      </ThemedText>
                      <ThemedText
                        type="bodySmall"
                        numberOfLines={1}
                        style={styles.secondaryText}
                      >
                        {locationName || "Sân tập Taekwondo Văn Quán"}
                      </ThemedText>
                    </View>
                  </View>

                  <View style={styles.cardDivider} />

                  <View style={styles.packageRow}>
                    <ThemedText type="bodySmall" style={styles.secondaryText}>
                      Gói học đang sử dụng
                    </ThemedText>
                    <ThemedText type="bodySmall" style={styles.packageValue}>
                      {trainingPlanLabel}
                    </ThemedText>
                  </View>
                </View>
              </View>

              <View style={styles.sectionBlock}>
                <View style={styles.sectionHeaderRow}>
                  <ThemedText type="title" style={styles.blackText}>
                    Lịch tập bù
                  </ThemedText>
                  <ThemedText type="bodySmall" style={styles.secondaryText}>
                    Không bắt buộc
                  </ThemedText>
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Chọn lịch tập bù"
                  onPress={() => setPickerVisible(true)}
                  style={({ pressed }) => [
                    styles.makeupDashedCard,
                    activeEffect(pressed, "pressedScale"),
                  ]}
                >
                  <View style={styles.plusCircle}>
                    <AppIcon
                      icon={<Plus />}
                      size={18}
                      color={Colors.light.primaryPressed}
                    />
                  </View>
                  <View style={styles.makeupPickerCopy}>
                    <ThemedText type="action" style={styles.makeupPickerTitle}>
                      Chọn lịch tập bù
                    </ThemedText>
                    <ThemedText type="bodySmall" style={styles.secondaryText}>
                      {makeupQuery.data?.leaveSessionType === "REQUIRED"
                        ? "Theo lịch bắt buộc hoặc tiêu chuẩn của gói học"
                        : "Theo lịch tiêu chuẩn của gói học"}
                    </ThemedText>
                  </View>
                  <AppIcon
                    icon={<ChevronRight />}
                    size={18}
                    color={Colors.light.textSecondary}
                  />
                </Pressable>

                <ThemedText type="bodySmall" style={styles.secondaryText}>
                  Bạn có thể xin nghỉ mà không đăng ký tập bù.
                </ThemedText>
              </View>
            </>
          ) : (
            <View style={styles.sectionBlock}>
              <ThemedText type="title" style={styles.blackText}>
                Thay đổi lịch tập
              </ThemedText>
              <View style={styles.cleanCard}>
                <View style={styles.timelineItem}>
                  <View style={styles.timelineRail}>
                    <View style={[styles.timelineDot, styles.timelineDotLeave]}>
                      <AppIcon
                        icon={<X />}
                        size={12}
                        color={Colors.light.primary}
                      />
                    </View>
                    <View style={styles.timelineLine} />
                  </View>
                  <View style={styles.timelineContent}>
                    <ThemedText style={styles.timelineLeaveLabel}>
                      BUỔI XIN NGHỈ
                    </ThemedText>
                    <ThemedText type="heading" style={styles.blackText}>
                      {formatTimeRange(startTime, endTime)}
                    </ThemedText>
                    <ThemedText type="bodySmall" style={styles.secondaryText}>
                      {leaveDateInfo
                        ? `${leaveDateInfo.weekdayLower}, ${leaveDateInfo.formatted}`
                        : ""}
                    </ThemedText>
                    <ThemedText type="bodySmall" style={styles.secondaryText}>
                      {locationName || "Sân tập Taekwondo Văn Quán"}
                    </ThemedText>
                  </View>
                </View>

                <View style={styles.timelineItem}>
                  <View style={styles.timelineRail}>
                    <View
                      style={[styles.timelineDot, styles.timelineDotMakeup]}
                    >
                      <AppIcon
                        icon={<Check />}
                        size={12}
                        color={Colors.light.success}
                      />
                    </View>
                  </View>
                  <View style={styles.timelineContent}>
                    <View style={styles.makeupTimelineHeader}>
                      <ThemedText style={styles.timelineMakeupLabel}>
                        BUỔI TẬP BÙ ĐỀ XUẤT
                      </ThemedText>
                      <Pressable
                        accessibilityRole="button"
                        hitSlop={8}
                        onPress={() => setPickerVisible(true)}
                      >
                        <ThemedText
                          type="bodySmall"
                          style={styles.changeActionText}
                        >
                          Thay đổi
                        </ThemedText>
                      </Pressable>
                    </View>
                    <ThemedText type="heading" style={styles.blackText}>
                      {formatTimeRange(
                        selectedMakeup.startTime,
                        selectedMakeup.endTime,
                      )}
                    </ThemedText>
                    <View style={styles.makeupTimelineFooter}>
                      <View style={styles.makeupDateMeta}>
                        <ThemedText
                          type="bodySmall"
                          style={styles.secondaryText}
                        >
                          {makeupDateInfo
                            ? `${makeupDateInfo.weekdayLower}, ${makeupDateInfo.formatted}`
                            : selectedMakeup.sessionDate}
                        </ThemedText>
                        <ThemedText
                          type="bodySmall"
                          style={styles.secondaryText}
                        >
                          {getBranchLocationLabel(selectedMakeup.locationName)}
                        </ThemedText>
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        hitSlop={8}
                        onPress={() => setSelectedMakeup(undefined)}
                      >
                        <ThemedText
                          type="bodySmall"
                          style={styles.secondaryText}
                        >
                          Bỏ chọn
                        </ThemedText>
                      </Pressable>
                    </View>
                  </View>
                </View>
              </View>
            </View>
          )}

          <View style={styles.sectionBlock}>
            <ThemedText type="title" style={styles.blackText}>
              Lý do / Ghi chú{" "}
              <ThemedText style={styles.requiredMark}>*</ThemedText>
            </ThemedText>
            <TextInput
              multiline
              value={reason}
              onFocus={() => setIsReasonFocused(true)}
              onBlur={() => setIsReasonFocused(false)}
              onChangeText={setReason}
              placeholder="Nhập lý do xin nghỉ cho học viên..."
              placeholderTextColor={Colors.light.textSecondary}
              maxLength={1000}
              style={styles.reasonInput}
            />
          </View>

          {selectedMakeup ? (
            <View style={styles.successBanner}>
              <AppIcon
                icon={<Check />}
                size={18}
                color={colorPrimitives.green[700]}
              />
              <ThemedText type="bodySmall" style={styles.successBannerText}>
                Không mất quyền lợi buổi tập nếu đơn và lịch tập bù được phê
                duyệt.
              </ThemedText>
            </View>
          ) : (
            <View style={styles.infoBanner}>
              <AppIcon
                icon={<InfoCircle />}
                size={18}
                color={Colors.light.accent}
              />
              <ThemedText type="bodySmall" style={styles.infoBannerText}>
                Đơn xin nghỉ cần được quản lý phê duyệt trước khi lịch tập được
                thay đổi.
              </ThemedText>
            </View>
          )}
        </View>
      </StackScreenLayout>

      <MakeupSessionPickerSheet
        visible={pickerVisible}
        trainingPlanLabel={trainingPlanLabel}
        leaveSessionType={makeupQuery.data?.leaveSessionType}
        options={makeupQuery.data?.options ?? []}
        selectedSessionId={selectedMakeup?.classSessionId}
        loading={makeupQuery.isLoading}
        onClose={() => setPickerVisible(false)}
        onConfirm={(option) => {
          setSelectedMakeup(option);
          setPickerVisible(false);
        }}
      />

      <ForfeitSessionDialog
        visible={forfeitVisible}
        submitting={createLeave.isPending}
        onSelectMakeup={() => {
          setForfeitVisible(false);
          setPickerVisible(true);
        }}
        onConfirmForfeit={() => void submitRequest(true)}
        onDismiss={() => setForfeitVisible(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 160,
    gap: 16,
  },
  stickyDock: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
  },
  dockedActionBar: {
    position: "relative",
  },
  center: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  cleanCard: {
    borderRadius: radii.lg,
    borderCurve: "continuous",
    backgroundColor: Colors.light.surface,
    padding: 16,
    gap: 12,
    boxShadow: "0 1px 4px rgba(0, 0, 0, 0.04)",
  },
  studentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  studentInfo: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  sectionBlock: {
    gap: 8,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sessionTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  dateBadge: {
    width: 64,
    height: 68,
    borderRadius: radii.md,
    borderCurve: "continuous",
    backgroundColor: hexToRgba(Colors.light.primary, 0.08),
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  dateBadgeWeekday: {
    fontFamily: fontFamilies.robotoMedium,
    fontSize: 10,
    color: Colors.light.primaryPressed,
  },
  dateBadgeDay: {
    fontFamily: fontFamilies.robotoExtraBold,
    fontWeight: "800",
    fontSize: 24,
    lineHeight: 28,
    color: Colors.light.primaryPressed,
    fontVariant: ["tabular-nums"],
  },
  sessionMeta: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  cardDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
  },
  packageRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  packageValue: {
    fontFamily: fontFamilies.robotoSemiBold,
    color: Colors.light.text,
  },
  makeupDashedCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    borderWidth: 1.2,
    borderStyle: "dashed",
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
  },
  plusCircle: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    backgroundColor: hexToRgba(Colors.light.primary, 0.1),
    alignItems: "center",
    justifyContent: "center",
  },
  makeupPickerCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  makeupPickerTitle: {
    color: Colors.light.primaryPressed,
  },
  timelineItem: {
    flexDirection: "row",
    gap: 12,
  },
  timelineRail: {
    width: 24,
    alignItems: "center",
  },
  timelineDot: {
    width: 22,
    height: 22,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.light.surface,
  },
  timelineDotLeave: {
    borderColor: Colors.light.primary,
  },
  timelineDotMakeup: {
    borderColor: Colors.light.success,
  },
  timelineLine: {
    flex: 1,
    width: 1.5,
    borderStyle: "dashed",
    borderLeftWidth: 1.5,
    borderColor: Colors.light.divider,
    marginVertical: 4,
  },
  timelineContent: {
    flex: 1,
    gap: 2,
    paddingBottom: 12,
  },
  timelineLeaveLabel: {
    fontFamily: fontFamilies.robotoSemiBold,
    fontSize: 12,
    color: Colors.light.primaryPressed,
    letterSpacing: 0.4,
  },
  makeupTimelineHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  timelineMakeupLabel: {
    fontFamily: fontFamilies.robotoSemiBold,
    fontSize: 12,
    color: colorPrimitives.green[700],
    letterSpacing: 0.4,
  },
  changeActionText: {
    fontFamily: fontFamilies.robotoSemiBold,
    color: Colors.light.primaryPressed,
  },
  makeupTimelineFooter: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 8,
  },
  makeupDateMeta: {
    flex: 1,
    gap: 2,
  },
  requiredMark: {
    color: Colors.light.primary,
  },
  reasonInput: {
    ...typography.bodySmall,
    minHeight: 108,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    backgroundColor: Colors.light.surface,
    color: Colors.light.text,
    textAlignVertical: "top",
  },
  infoBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: radii.md,
    borderCurve: "continuous",
    backgroundColor: Colors.light.infoSoft,
  },
  infoBannerText: {
    flex: 1,
    color: Colors.light.text,
  },
  successBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: radii.md,
    borderCurve: "continuous",
    backgroundColor: Colors.light.successSoft,
  },
  successBannerText: {
    flex: 1,
    color: colorPrimitives.green[700],
  },
  blackText: {
    color: Colors.light.text,
  },
  secondaryText: {
    color: Colors.light.textSecondary,
  },
});
