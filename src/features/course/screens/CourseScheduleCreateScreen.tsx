import { useCallback } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";

import type { CourseScheduleUpsertRequest } from "@/features/course/api/course.dto";
import {
  CourseScheduleClassPicker,
  CourseScheduleFormFields,
  useCourseScheduleFormState,
} from "@/features/course/components/CourseScheduleFormFields";
import { useAddCourseSchedule } from "@/features/course/queries/courseCatalogQueries";
import { getApiErrorMessage } from "@/infrastructure/http/httpError";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { useToast } from "@/shared/ui/Toast";

export function CourseScheduleCreateScreen({
  courseId,
  initialSessionType = "STANDARD",
}: {
  courseId: string;
  initialSessionType?: "REQUIRED" | "STANDARD";
}) {
  const router = useRouter();
  const toast = useToast();
  const addSchedule = useAddCourseSchedule();

  const handleCancel = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(
        `/courses/${courseId}/schedules?sessionType=${initialSessionType}` as never,
      );
    }
  }, [courseId, initialSessionType, router]);

  const handleSubmit = useCallback(
    async (request: CourseScheduleUpsertRequest) => {
      try {
        await addSchedule.mutateAsync({ courseId, request });
        toast.show({
          message: "Tạo lịch học thành công",
          variant: "success",
        });
        handleCancel();
      } catch (error) {
        toast.show({
          message: getApiErrorMessage(
            error,
            "Không thể tạo lịch học. Vui lòng thử lại.",
          ),
          variant: "error",
        });
      }
    },
    [addSchedule, courseId, handleCancel, toast],
  );

  const form = useCourseScheduleFormState({
    active: true,
    mode: "create",
    initialSessionType,
    submitting: addSchedule.isPending,
    canSubmitSchedule: true,
    onCancel: handleCancel,
    onSubmit: (request) => void handleSubmit(request),
  });

  return (
    <StackScreenLayout
      title="Tạo lịch học"
      keyboardAware
      refreshEnabled={false}
      floatingContent={
        form.scheduleActions.length ? (
          <FloatingActionBar actions={form.scheduleActions} />
        ) : undefined
      }
    >
      <View style={styles.content}>
        <CourseScheduleFormFields
          submitting={addSchedule.isPending}
          canSubmitSchedule
          form={form}
        />
        <CourseScheduleClassPicker form={form} useModal />
      </View>
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 140,
    gap: 16,
  },
});
