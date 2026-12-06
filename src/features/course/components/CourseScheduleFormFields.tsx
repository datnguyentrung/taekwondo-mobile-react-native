import { useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import type {
  CourseScheduleUpdateRequest,
  CourseScheduleUpsertRequest,
} from "@/features/course/api/course.dto";
import type { CourseScheduleView } from "@/features/course/domain/course.types";
import {
  useCourseCreateOptions,
  useCourseScheduleTypeChangePolicy,
} from "@/features/course/queries/courseCatalogQueries";
import { WeekdayLabel } from "@/features/class-schedule/constants/class-schedule.constants";
import {
  AdminChip,
  AdminEmptyState,
  AdminField,
  AdminLoadingState,
  AdminPickerField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import type { FloatingActionItem } from "@/shared/ui/FloatingActionBar";
import { PickerPopover } from "@/shared/ui/PickerPopover";
import { ThemedText } from "@/shared/ui/ThemedText";
import { formatDateYMD } from "@/shared/utils/dateTime";
import { Colors } from "@/theme";

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function defaultInactiveEndDate(startDate: string) {
  const today = formatDateYMD(Date.now());
  return startDate && startDate > today ? startDate : today;
}

export function useCourseScheduleFormState({
  active,
  mode,
  schedule,
  submitting,
  canSubmitSchedule,
  onCancel,
  onSubmit,
}: {
  active: boolean;
  mode: "create" | "edit";
  schedule?: CourseScheduleView;
  submitting: boolean;
  canSubmitSchedule: boolean;
  onCancel: () => void;
  onSubmit: (request: CourseScheduleUpdateRequest) => void;
}) {
  const [classScheduleId, setClassScheduleId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [status, setStatus] =
    useState<CourseScheduleUpsertRequest["status"]>("ACTIVE");
  const [sessionType, setSessionType] = useState<"REQUIRED" | "STANDARD">(
    "STANDARD",
  );
  const [effectiveFrom, setEffectiveFrom] = useState("");
  const [pickerVisible, setPickerVisible] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [today] = useState(() => formatDateYMD(Date.now()));

  const typeChanged =
    mode === "edit" &&
    Boolean(schedule) &&
    sessionType !== (schedule?.sessionType ?? "STANDARD");
  const typePolicy = useCourseScheduleTypeChangePolicy(
    schedule?.courseScheduleId,
    active && typeChanged,
  );
  const effectiveDate =
    effectiveFrom ||
    (typePolicy.data?.requiresEffectiveDate
      ? typePolicy.data.suggestedEffectiveFrom
      : "");
  const optionsQuery = useCourseCreateOptions(active);

  useEffect(() => {
    if (!active) return;
    if (mode === "edit" && schedule) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setClassScheduleId(schedule.classScheduleId);
      setStartDate(schedule.startDate);
      setEndDate(schedule.endDate ?? "");
      setStatus(schedule.status);
      setSessionType(schedule.sessionType ?? "STANDARD");
    } else {
      setClassScheduleId("");
      setStartDate(formatDateYMD(Date.now()));
      setEndDate("");
      setStatus("ACTIVE");
      setSessionType("STANDARD");
    }
    setAttempted(false);
    setEffectiveFrom("");
    setPickerVisible(false);
  }, [active, mode, schedule]);

  const schedules = optionsQuery.data?.content ?? [];
  const selected = schedules.find(
    (item) => item.scheduleId === classScheduleId,
  );

  const errors = useMemo(
    () => ({
      classScheduleId: classScheduleId ? undefined : "Vui lòng chọn lịch lớp.",
      startDate: isValidDate(startDate)
        ? undefined
        : "Ngày bắt đầu phải đúng định dạng YYYY-MM-DD.",
      endDate:
        endDate && !isValidDate(endDate)
          ? "Ngày kết thúc phải đúng định dạng YYYY-MM-DD."
          : endDate && isValidDate(startDate) && endDate < startDate
            ? "Ngày kết thúc không được trước ngày bắt đầu."
            : undefined,
      effectiveFrom:
        typeChanged &&
        effectiveDate &&
        (!isValidDate(effectiveDate) ||
          new Date(`${effectiveDate}T12:00:00`).getDay() !== 1 ||
          effectiveDate <= today ||
          effectiveDate <= (schedule?.startDate ?? ""))
          ? "Chọn thứ Hai trong tương lai, sau ngày bắt đầu lịch."
          : typeChanged &&
              effectiveDate &&
              schedule?.endDate &&
              effectiveDate > schedule.endDate
            ? "Ngày hiệu lực phải nằm trong thời hạn lịch."
            : undefined,
      metadata:
        typeChanged &&
        schedule &&
        (classScheduleId !== schedule.classScheduleId ||
          startDate !== schedule.startDate ||
          (endDate || null) !== schedule.endDate ||
          status !== schedule.status)
          ? "Hãy lưu thay đổi ngày, giờ hoặc trạng thái riêng trước khi đổi loại buổi học."
          : undefined,
    }),
    [
      classScheduleId,
      endDate,
      startDate,
      typeChanged,
      effectiveDate,
      schedule,
      status,
      today,
    ],
  );

  const valid =
    !Object.values(errors).some(Boolean) &&
    (!typeChanged || Boolean(typePolicy.data));
  const isEdit = mode === "edit";
  const submitLabel = isEdit ? "Lưu" : "Tạo lịch";
  const scheduleLabel = selected
    ? `${selected.branch.name} · ${WeekdayLabel[selected.weekday]} · ${selected.startTime.slice(0, 5)} – ${selected.endTime.slice(0, 5)}`
    : undefined;

  const scheduleActions: FloatingActionItem[] = canSubmitSchedule
    ? [
        {
          key: "cancel",
          label: "Hủy",
          variant: "outline",
          disabled: submitting,
          onPress: onCancel,
        },
        {
          key: "submit",
          label: submitLabel,
          variant: "primary",
          loading: submitting,
          onPress: () => {
            setAttempted(true);
            if (!valid) return;
            onSubmit({
              classScheduleId,
              startDate,
              endDate:
                status === "INACTIVE"
                  ? endDate || defaultInactiveEndDate(startDate)
                  : endDate || null,
              status,
              sessionType,
              ...(typeChanged && effectiveDate
                ? { effectiveFrom: effectiveDate }
                : {}),
            });
          },
        },
      ]
    : [];

  return {
    classScheduleId,
    setClassScheduleId,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    status,
    setStatus,
    sessionType,
    setSessionType,
    effectiveDate,
    setEffectiveFrom,
    typeChanged,
    typePolicy,
    pickerVisible,
    setPickerVisible,
    attempted,
    optionsQuery,
    schedules,
    scheduleLabel,
    errors,
    scheduleActions,
  };
}

export function CourseScheduleFormFields({
  schedule,
  submitting,
  canSubmitSchedule,
  form,
}: {
  schedule?: CourseScheduleView;
  submitting: boolean;
  canSubmitSchedule: boolean;
  form: ReturnType<typeof useCourseScheduleFormState>;
}) {
  return (
    <>
      {schedule?.successorScheduleId ? (
        <ThemedText type="bodySmall">
          Đây là phiên bản lịch cũ. Hãy mở phiên bản lịch mới để chỉnh sửa.
        </ThemedText>
      ) : null}
      <View style={styles.fieldGroup}>
        <View style={styles.chips}>
          <AdminChip
            label="Bắt buộc"
            selected={form.sessionType === "REQUIRED"}
            onPress={
              canSubmitSchedule
                ? () => form.setSessionType("REQUIRED")
                : undefined
            }
          />
          <AdminChip
            label="Tiêu chuẩn"
            selected={form.sessionType === "STANDARD"}
            onPress={
              canSubmitSchedule
                ? () => form.setSessionType("STANDARD")
                : undefined
            }
          />
        </View>
        {form.typeChanged ? (
          <View style={styles.fieldGroup}>
            {form.typePolicy.isPending ? <AdminLoadingState /> : null}
            {form.typePolicy.isError ? (
              <ThemedText accessibilityRole="alert" type="bodySmall">
                Không thể kiểm tra đăng ký của lịch. Hãy đóng và mở lại biểu mẫu
                để thử lại.
              </ThemedText>
            ) : null}
            {form.typePolicy.data ? (
              <ThemedText type="bodySmall">
                {form.typePolicy.data.enrollmentCount} đăng ký ·{" "}
                {form.typePolicy.data.bookingCount} booking.{" "}
                {form.typePolicy.data.requiresEffectiveDate
                  ? "Chọn ngày hiệu lực. Hệ thống kiểm tra quota trước khi chuyển sang lịch mới; giữ nguyên các buổi cũ."
                  : "Chưa có đăng ký/booking: để trống ngày để áp dụng ngay cho các buổi chưa diễn ra."}
              </ThemedText>
            ) : null}
            <AdminField
              label={
                form.typePolicy.data?.requiresEffectiveDate
                  ? "Ngày hiệu lực *"
                  : "Ngày hiệu lực"
              }
              value={form.effectiveDate}
              placeholder="YYYY-MM-DD"
              editable={!submitting}
              keyboardType="numbers-and-punctuation"
              onChangeText={form.setEffectiveFrom}
            />
            <ThemedText type="bodySmall">
              Đổi từ ngày hiệu lực áp dụng vào thứ Hai trong tương lai. Nếu
              quota không phù hợp, cần đổi lịch đăng ký hoặc chọn ngày sau khi
              đăng ký kết thúc.
            </ThemedText>
            {form.attempted && form.errors.effectiveFrom ? (
              <FieldError message={form.errors.effectiveFrom} />
            ) : null}
            {form.errors.metadata ? (
              <FieldError message={form.errors.metadata} />
            ) : null}
          </View>
        ) : null}
        <AdminPickerField
          label="Lịch lớp *"
          valueLabel={form.scheduleLabel}
          placeholder="Chọn lịch lớp"
          onPress={() => {
            if (canSubmitSchedule && !submitting) form.setPickerVisible(true);
          }}
        />
        {form.attempted && form.errors.classScheduleId ? (
          <FieldError message={form.errors.classScheduleId} />
        ) : null}
        {form.optionsQuery.isLoading ? <AdminLoadingState /> : null}
        {form.optionsQuery.error ? (
          <AdminEmptyState message="Không thể tải danh sách lịch lớp." />
        ) : null}
      </View>

      <View style={styles.fieldGroup}>
        <AdminField
          label="Ngày bắt đầu *"
          value={form.startDate}
          placeholder="YYYY-MM-DD"
          editable={canSubmitSchedule && !submitting}
          keyboardType="numbers-and-punctuation"
          onChangeText={form.setStartDate}
        />
        {form.attempted && form.errors.startDate ? (
          <FieldError message={form.errors.startDate} />
        ) : null}
      </View>

      <View style={styles.fieldGroup}>
        <AdminField
          label="Ngày kết thúc"
          value={form.endDate}
          placeholder="YYYY-MM-DD (không bắt buộc)"
          editable={canSubmitSchedule && !submitting}
          keyboardType="numbers-and-punctuation"
          onChangeText={form.setEndDate}
        />
        {form.attempted && form.errors.endDate ? (
          <FieldError message={form.errors.endDate} />
        ) : null}
      </View>

      <View style={styles.fieldGroup}>
        <ThemedText type="featureLabel">Trạng thái lịch *</ThemedText>
        <View style={styles.chips}>
          <AdminChip
            label="Hoạt động"
            tone="success"
            selected={form.status === "ACTIVE"}
            onPress={
              !canSubmitSchedule || submitting
                ? undefined
                : () => {
                    if (form.status === "INACTIVE") form.setEndDate("");
                    form.setStatus("ACTIVE");
                  }
            }
          />
          <AdminChip
            label="Ngừng hoạt động"
            selected={form.status === "INACTIVE"}
            onPress={
              !canSubmitSchedule || submitting
                ? undefined
                : () => {
                    if (!form.endDate) {
                      form.setEndDate(defaultInactiveEndDate(form.startDate));
                    }
                    form.setStatus("INACTIVE");
                  }
            }
          />
        </View>
      </View>
    </>
  );
}

export function CourseScheduleClassPicker({
  form,
  useModal = false,
}: {
  form: ReturnType<typeof useCourseScheduleFormState>;
  useModal?: boolean;
}) {
  return (
    <PickerPopover
      visible={form.pickerVisible}
      useModal={useModal}
      title="Chọn lịch lớp"
      subtitle="Lịch học khả dụng"
      selectedValue={form.classScheduleId}
      onSelect={form.setClassScheduleId}
      onClose={() => form.setPickerVisible(false)}
      options={form.schedules
        .filter((item) => item.status === "ACTIVE")
        .map((item) => ({
          value: item.scheduleId,
          label: `${item.branch.name} · ${WeekdayLabel[item.weekday]}`,
          subtitle: `${item.startTime.slice(0, 5)} – ${item.endTime.slice(0, 5)}`,
        }))}
    />
  );
}

function FieldError({ message }: { message: string }) {
  return (
    <ThemedText accessibilityRole="alert" type="bodySmall" style={styles.error}>
      {message}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  fieldGroup: { gap: 6 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  error: { color: Colors.light.error },
});
