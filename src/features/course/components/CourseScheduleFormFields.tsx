import { useEffect, useMemo, useState } from "react";
import { StyleSheet, Pressable, View } from "react-native";

import type {
  CourseScheduleUpdateRequest,
  CourseScheduleUpsertRequest,
} from "@/features/course/api/course.dto";
import type { CourseScheduleView } from "@/features/course/domain/course.types";
import {
  useCourseCreateOptions,
  useCourseScheduleTypeChangePolicy,
} from "@/features/course/queries/courseCatalogQueries";
import {
  WeekdayLabel,
  WeekdayValues,
  type Weekday,
} from "../constants/schedule.constants";
import {
  AdminChip,
  AdminEmptyState,
  AdminField,
  AdminLoadingState,
  AdminPickerField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { DatePickerSheet } from "@/shared/ui/DatePickerSheet";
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

function isValidTime(value: string) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.exec(value.trim());
  return Boolean(match);
}

function toHm(value?: string | null) {
  if (!value) return "";
  return value.trim().slice(0, 5);
}

function defaultInactiveEndDate(startDate: string) {
  const today = formatDateYMD(Date.now());
  return startDate && startDate > today ? startDate : today;
}

export function useCourseScheduleFormState({
  active,
  mode,
  schedule,
  initialSessionType = "STANDARD",
  submitting,
  canSubmitSchedule,
  onCancel,
  onSubmit,
}: {
  active: boolean;
  mode: "create" | "edit";
  schedule?: CourseScheduleView;
  initialSessionType?: "REQUIRED" | "STANDARD";
  submitting: boolean;
  canSubmitSchedule: boolean;
  onCancel: () => void;
  onSubmit: (request: CourseScheduleUpdateRequest) => void;
}) {
  const [branchId, setBranchId] = useState<number | null>(null);
  const [weekday, setWeekday] = useState<Weekday>("MONDAY");
  const [startTime, setStartTime] = useState("18:00");
  const [endTime, setEndTime] = useState("19:30");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [status, setStatus] =
    useState<CourseScheduleUpsertRequest["status"]>("ACTIVE");
  const [sessionType, setSessionType] = useState<"REQUIRED" | "STANDARD">(
    initialSessionType,
  );
  const [effectiveFrom, setEffectiveFrom] = useState("");
  const [pickerVisible, setPickerVisible] = useState(false);
  const [datePickerTarget, setDatePickerTarget] = useState<
    "startDate" | "endDate" | null
  >(null);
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
      setBranchId(schedule.branchId ?? null);
      setWeekday((schedule.weekday as Weekday) ?? "MONDAY");
      setStartTime(toHm(schedule.startTime) || "18:00");
      setEndTime(toHm(schedule.endTime) || "19:30");
      setStartDate(schedule.startDate);
      setEndDate(schedule.endDate ?? "");
      setStatus(schedule.status);
      setSessionType(schedule.sessionType ?? "STANDARD");
    } else {
      setBranchId(null);
      setWeekday("MONDAY");
      setStartTime("18:00");
      setEndTime("19:30");
      setStartDate(formatDateYMD(Date.now()));
      setEndDate("");
      setStatus("ACTIVE");
      setSessionType(initialSessionType);
    }
    setAttempted(false);
    setEffectiveFrom("");
    setPickerVisible(false);
    setDatePickerTarget(null);
  }, [active, initialSessionType, mode, schedule]);

  const branches = optionsQuery.data?.content ?? [];
  const selectedBranch = branches.find((item) => item.branchId === branchId);

  const errors = useMemo(
    () => ({
      branchId: branchId ? undefined : "Vui lòng chọn cơ sở.",
      startTime: isValidTime(startTime)
        ? undefined
        : "Giờ bắt đầu phải đúng định dạng HH:mm.",
      endTime: !isValidTime(endTime)
        ? "Giờ kết thúc phải đúng định dạng HH:mm."
        : isValidTime(startTime) && toHm(endTime) <= toHm(startTime)
          ? "Giờ kết thúc phải sau giờ bắt đầu."
          : undefined,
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
        (branchId !== (schedule.branchId ?? null) ||
          weekday !== schedule.weekday ||
          toHm(startTime) !== toHm(schedule.startTime) ||
          toHm(endTime) !== toHm(schedule.endTime) ||
          startDate !== schedule.startDate ||
          (endDate || null) !== schedule.endDate ||
          status !== schedule.status)
          ? "Hãy lưu thay đổi ngày, giờ hoặc trạng thái riêng trước khi đổi loại buổi học."
          : undefined,
    }),
    [
      branchId,
      weekday,
      startTime,
      endTime,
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
  const branchLabel = selectedBranch
    ? selectedBranch.name
    : schedule?.branchName || undefined;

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
          requiresNetwork: true,
          variant: "primary",
          loading: submitting,
          onPress: () => {
            setAttempted(true);
            if (!valid || !branchId) return;
            onSubmit({
              branchId,
              weekday,
              startTime: toHm(startTime),
              endTime: toHm(endTime),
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
    branchId,
    setBranchId,
    weekday,
    setWeekday,
    startTime,
    setStartTime,
    endTime,
    setEndTime,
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
    datePickerTarget,
    setDatePickerTarget,
    attempted,
    optionsQuery,
    branches,
    branchLabel,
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
          label="Cơ sở *"
          valueLabel={form.branchLabel}
          placeholder="Chọn cơ sở"
          onPress={() => {
            if (canSubmitSchedule && !submitting) form.setPickerVisible(true);
          }}
        />
        {form.attempted && form.errors.branchId ? (
          <FieldError message={form.errors.branchId} />
        ) : null}
        {form.optionsQuery.isLoading ? <AdminLoadingState /> : null}
        {form.optionsQuery.error ? (
          <AdminEmptyState message="Không thể tải danh sách cơ sở." />
        ) : null}
      </View>

      <View style={styles.fieldGroup}>
        <ThemedText type="featureLabel">Thứ trong tuần *</ThemedText>
        <View style={styles.chips}>
          {WeekdayValues.map((day) => (
            <AdminChip
              key={day}
              label={WeekdayLabel[day]}
              selected={form.weekday === day}
              onPress={
                !canSubmitSchedule || submitting
                  ? undefined
                  : () => form.setWeekday(day)
              }
            />
          ))}
        </View>
      </View>

      <View style={styles.timeRow}>
        <View style={[styles.fieldGroup, styles.timeField]}>
          <AdminField
            label="Giờ bắt đầu *"
            value={form.startTime}
            placeholder="HH:mm"
            editable={canSubmitSchedule && !submitting}
            keyboardType="numbers-and-punctuation"
            onChangeText={form.setStartTime}
          />
          {form.attempted && form.errors.startTime ? (
            <FieldError message={form.errors.startTime} />
          ) : null}
        </View>
        <View style={[styles.fieldGroup, styles.timeField]}>
          <AdminField
            label="Giờ kết thúc *"
            value={form.endTime}
            placeholder="HH:mm"
            editable={canSubmitSchedule && !submitting}
            keyboardType="numbers-and-punctuation"
            onChangeText={form.setEndTime}
          />
          {form.attempted && form.errors.endTime ? (
            <FieldError message={form.errors.endTime} />
          ) : null}
        </View>
      </View>

      <View style={styles.fieldGroup}>
        <AdminPickerField
          label="Ngày bắt đầu *"
          valueLabel={form.startDate || undefined}
          placeholder="Chọn ngày bắt đầu"
          onPress={() => {
            if (canSubmitSchedule && !submitting) {
              form.setDatePickerTarget("startDate");
            }
          }}
        />
        {form.attempted && form.errors.startDate ? (
          <FieldError message={form.errors.startDate} />
        ) : null}
      </View>

      <View style={styles.fieldGroup}>
        <AdminPickerField
          label="Ngày kết thúc"
          valueLabel={form.endDate || undefined}
          placeholder="Chọn ngày kết thúc (không bắt buộc)"
          onPress={() => {
            if (canSubmitSchedule && !submitting) {
              form.setDatePickerTarget("endDate");
            }
          }}
        />
        {form.endDate && canSubmitSchedule && !submitting ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Xóa ngày kết thúc"
            onPress={() => form.setEndDate("")}
            style={styles.clearDateButton}
          >
            <ThemedText type="caption" style={styles.clearDateText}>
              Xóa ngày kết thúc
            </ThemedText>
          </Pressable>
        ) : null}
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
  const maxYear = new Date().getFullYear() + 5;
  const activeDateTarget = form.datePickerTarget;

  return (
    <>
      <PickerPopover
        visible={form.pickerVisible}
        useModal={useModal}
        title="Chọn cơ sở"
        subtitle="Cơ sở hoạt động"
        selectedValue={form.branchId ? String(form.branchId) : ""}
        onSelect={(value) => form.setBranchId(Number(value))}
        onClose={() => form.setPickerVisible(false)}
        options={form.branches
          .filter((item) => item.status === "OPERATING")
          .map((item) => ({
            value: String(item.branchId),
            label: item.name,
            subtitle: item.address ?? undefined,
          }))}
      />
      <DatePickerSheet
        visible={activeDateTarget !== null}
        presentation={useModal ? "modal" : "inline"}
        title={
          activeDateTarget === "startDate"
            ? "Chọn ngày bắt đầu"
            : "Chọn ngày kết thúc"
        }
        value={
          activeDateTarget === "startDate" ? form.startDate : form.endDate
        }
        minYear={2020}
        maxYear={maxYear}
        onClose={() => form.setDatePickerTarget(null)}
        onConfirm={(dateYmd) => {
          if (activeDateTarget === "startDate") {
            form.setStartDate(dateYmd);
          } else if (activeDateTarget === "endDate") {
            form.setEndDate(dateYmd);
          }
          form.setDatePickerTarget(null);
        }}
      />
    </>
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
  timeRow: { flexDirection: "row", gap: 12 },
  timeField: { flex: 1 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  clearDateButton: { alignSelf: "flex-start", paddingVertical: 4 },
  clearDateText: { color: Colors.light.primary, fontWeight: "600" },
  error: { color: Colors.light.error },
});
