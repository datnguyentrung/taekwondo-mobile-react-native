import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { courseApi } from "@/features/course/api/courseApi";
import type { CourseSimpleResponse } from "@/features/course/api/course.dto";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import {
  AdminButton,
  AdminChip,
  AdminField,
  AdminPickerField,
  AdminPickerSheet,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { formatNumberWithCommas, parseRawNumber } from "@/shared/utils/currency";
import { Colors, Spacing } from "@/theme";
import type {
  TrainingPlanCreateRequest,
  TrainingPlanSimpleResponse,
  TrainingPlanStatus,
} from "../api/trainingPlan.dto";

type Props = {
  visible: boolean;
  plan?: TrainingPlanSimpleResponse | null;
  courseId?: string;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (request: TrainingPlanCreateRequest) => void;
};

const MAX_INT32 = 2147483647;

function isValidPositiveOrZeroInt(value: string): boolean {
  return (
    /^\d+$/.test(value) &&
    Number.isSafeInteger(Number(value)) &&
    Number(value) <= MAX_INT32
  );
}

function FormBody({
  visible,
  plan,
  courseId,
  submitting,
  onClose,
  onSubmit,
}: Props) {
  const [selectedCourse, setCourse] = useState(
    plan?.course.courseId ?? courseId ?? "",
  );
  const [required, setRequired] = useState(
    String(plan?.requiredSessionsPerWeek ?? 0),
  );
  const [standard, setStandard] = useState(
    String(plan?.standardSessionsPerWeek ?? 2),
  );
  const [months, setMonths] = useState(String(plan?.durationMonths ?? 1));
  const [sessions, setSessions] = useState(
    String(plan?.includedSessionCount ?? 8),
  );
  const [basePrice, setBase] = useState(
    plan ? formatNumberWithCommas(plan.basePrice) : "",
  );
  const [finalPrice, setPrice] = useState(
    plan ? formatNumberWithCommas(plan.finalPrice) : "",
  );
  const [status, setStatus] = useState<TrainingPlanStatus>(
    plan?.status ?? "ACTIVE",
  );
  const [picking, setPicking] = useState(false);

  const courses = useQuery({
    queryKey: ["plan-course-picker"],
    enabled: visible,
    queryFn: async ({ signal }) => {
      const result: CourseSimpleResponse[] = [];
      for (let page = 0; ; page++) {
        const data = await courseApi.list({ page, size: 100 }, { signal });
        result.push(...data.content);
        if (data.last || !data.content.length || page + 1 >= data.totalPages) {
          return result;
        }
      }
    },
  });

  const valid =
    Boolean(selectedCourse) &&
    [required, standard, months, sessions].every(isValidPositiveOrZeroInt) &&
    Number(required) + Number(standard) > 0 &&
    Number(months) > 0 &&
    Number(sessions) > 0;

  const submitLabel = plan ? "Lưu thay đổi" : "Tạo gói học";

  return (
    <BottomSheetWindow
      visible={visible}
      title={plan ? "Chỉnh sửa gói học" : "Tạo gói học"}
      onClose={onClose}
      overlay={
        <AdminPickerSheet
          visible={picking}
          presentation="inline"
          title="Chọn khóa học"
          searchable
          loading={courses.isPending}
          options={(courses.data ?? []).map((c) => ({
            value: c.courseId,
            label: c.name,
          }))}
          selectedValue={selectedCourse}
          onSelect={(id) => {
            setCourse(id);
            setPicking(false);
          }}
          onClose={() => setPicking(false)}
        />
      }
      footer={
        <FloatingActionBar
          placement="sheet"
          actions={[
            {
              label: "Hủy",
              accessibilityLabel: "Hủy",
              variant: "outline",
              disabled: submitting,
              onPress: onClose,
              flex: 1,
            },
            {
              label: submitLabel,
              requiresNetwork: true,
              accessibilityLabel: submitLabel,
              variant: "primary",
              loading: submitting,
              disabled: !valid,
              onPress: () =>
                onSubmit({
                  courseId: selectedCourse,
                  requiredSessionsPerWeek: Number(required),
                  standardSessionsPerWeek: Number(standard),
                  durationMonths: Number(months),
                  includedSessionCount: Number(sessions),
                  basePrice: parseRawNumber(basePrice),
                  finalPrice: parseRawNumber(finalPrice),
                  status,
                }),
              flex: 1.3,
            },
          ]}
        />
      }
    >
      <View style={styles.content}>
        <AdminPickerField
          label="Khóa học"
          placeholder="Chọn khóa học"
          valueLabel={
            courses.data?.find((c) => c.courseId === selectedCourse)?.name ??
            plan?.course.name
          }
          onPress={() => {
            if (!courseId) setPicking(true);
          }}
        />
        {courses.isError ? (
          <AdminButton
            label="Thử tải lại khóa học"
            onPress={() => void courses.refetch()}
          />
        ) : null}
        <ThemedText type="bodySmall" style={styles.hint}>
          Cấp độ được lấy từ khóa học. Gói đã bán không thể thay đổi cấu hình số
          buổi.
        </ThemedText>

        <View style={styles.fieldRow}>
          <AdminField
            style={styles.halfField}
            label="Buổi bắt buộc/tuần"
            value={required}
            onChangeText={setRequired}
            keyboardType="numeric"
          />
          <AdminField
            style={styles.halfField}
            label="Buổi tiêu chuẩn/tuần"
            value={standard}
            onChangeText={setStandard}
            keyboardType="numeric"
          />
        </View>

        <View style={styles.fieldRow}>
          <AdminField
            style={styles.halfField}
            label="Thời lượng (tháng)"
            value={months}
            onChangeText={setMonths}
            keyboardType="numeric"
          />
          <AdminField
            style={styles.halfField}
            label="Tổng số buổi trong gói"
            value={sessions}
            onChangeText={setSessions}
            keyboardType="numeric"
          />
        </View>

        <View style={styles.fieldRow}>
          <AdminField
            style={styles.halfField}
            label="Giá gốc (đ)"
            value={basePrice}
            onChangeText={(v) => setBase(formatNumberWithCommas(v))}
            keyboardType="numeric"
          />
          <AdminField
            style={styles.halfField}
            label="Giá bán (đ)"
            value={finalPrice}
            onChangeText={(v) => setPrice(formatNumberWithCommas(v))}
            keyboardType="numeric"
          />
        </View>

        <View style={styles.chipRow}>
          <AdminChip
            label="Đang bán"
            selected={status === "ACTIVE"}
            onPress={() => setStatus("ACTIVE")}
          />
          <AdminChip
            label="Tạm dừng"
            selected={status === "INACTIVE"}
            onPress={() => setStatus("INACTIVE")}
          />
        </View>
      </View>
    </BottomSheetWindow>
  );
}

export function TrainingPlanFormSheet(props: Props) {
  return (
    <FormBody
      key={
        props.visible
          ? `open-${props.plan?.trainingPlanId ?? props.courseId ?? "new"}`
          : "closed"
      }
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 16,
    paddingBottom: 24,
    gap: 16,
  },
  hint: {
    color: Colors.light.textSecondary,
  },
  fieldRow: {
    flexDirection: "row",
    gap: Spacing.two,
    alignItems: "flex-end",
  },
  halfField: {
    flex: 1,
    minWidth: 0,
  },
  chipRow: {
    flexDirection: "row",
    gap: Spacing.two,
  },
});
