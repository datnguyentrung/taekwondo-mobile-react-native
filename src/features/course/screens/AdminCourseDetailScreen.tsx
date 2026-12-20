import { useRouter } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Bullhorn } from "reicon-react-native";

import {
  PostUpdateSuggestionCard,
  buildPostUpdateSuggestion,
  courseTarget,
  diffFields,
  useAnnouncementHistoryAccess,
  usePostUpdateSuggestion,
  useCourseAnnouncementScopes,
} from "@/features/announcement";
import { announcementTargetHistoryHref } from "@/features/announcement/components/AnnouncementHistoryMenuItem";
import { CourseDetailSkeleton } from "../components/CourseSkeletons";
import type { CourseResponse } from "@/features/course/api/course.dto";
import { CourseLevelLabel, CourseStatusLabel } from "@/features/course/constants/course.constants";
import { CourseAnnouncementScopeSheet } from "@/features/course/components/CourseAnnouncementScopeSheet";
import type { CourseStatus } from "@/features/course/constants/course.constants";
import { mapCourseApiToView } from "@/features/course/domain/course.mappers";
import type { CourseScheduleView, CourseView } from "@/features/course/domain/course.types";
import { CourseActionButtons } from "@/features/course/components/CourseActionButtons";
import { CourseEditSheet } from "@/features/course/components/CourseEditSheet";
import { Permission } from "@/features/authorization/domain/permissions";
import { useCan } from "@/features/authorization/hooks/useAccess";
import type { CourseRouteProps } from "@/features/student-commerce/types";
import { asHref } from "@/features/student-commerce/utils/studentCommerceUtils";
import { useIsReadOnly } from "@/infrastructure/query/connectivity";
import { useScreenRefresh } from "@/infrastructure/query/useScreenRefresh";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { resolveDetailTitle } from "@/routes/navigation/utils/screenTitle";
import { CancellableLoadingOverlay } from "@/shared/ui/CancellableLoadingOverlay";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { FloatingActionButton } from "@/shared/ui/FloatingActionButton";
import { useToast } from "@/shared/ui/Toast";
import { Colors } from "@/theme";
import { getApiErrorMessage } from "@/infrastructure/http/httpError";
import { formatDateYMD } from "@/shared/utils/dateTime";

import { CourseDetailContent } from "./CourseDetailContent";
import {
  useCourseCacheActions,
  useCourseDetail,
  useDeleteCourseSchedule,
  useDeleteCourse,
  useUpdateCourseSchedule,
} from "../queries/courseCatalogQueries";

export function AdminCourseDetailScreen({ courseId }: CourseRouteProps) {
  const router = useRouter();
  const toast = useToast();
  const [isEditSheetVisible, setIsEditSheetVisible] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isScopeSheetOpen, setIsScopeSheetOpen] = useState(false);
  const { suggestion, suggest, dismiss } = usePostUpdateSuggestion();
  const deleteAbortControllerRef = useRef<AbortController | null>(null);
  const scheduleDeleteAbortControllerRef = useRef<AbortController | null>(null);

  const courseQuery = useCourseDetail(courseId);
  const canReadAnnouncementHistory = useAnnouncementHistoryAccess(
    courseQuery.data?.courseId
      ? { type: "COURSE", id: courseQuery.data.courseId }
      : null,
  );
  const { registerCourse } = useCourseCacheActions();
  const deleteCourse = useDeleteCourse();
  const updateSchedule = useUpdateCourseSchedule();
  const deleteSchedule = useDeleteCourseSchedule();
  const canUpdateCourse = useCan(Permission.COURSE_UPDATE);
  const canDeleteCourse = useCan(Permission.COURSE_DELETE);
  const isReadOnly = useIsReadOnly();
  const canReadAssignments = useCan(Permission.COURSE_STAFF_ASSIGNMENT_READ);
  const canCreateAssignments = useCan(Permission.COURSE_STAFF_ASSIGNMENT_CREATE);
  const canUpdateAssignments = useCan(Permission.COURSE_STAFF_ASSIGNMENT_UPDATE);
  const canEndAssignments = useCan(Permission.COURSE_STAFF_ASSIGNMENT_DELETE);
  const canOpenScheduleEditor = canUpdateCourse || canReadAssignments || canCreateAssignments || canUpdateAssignments || canEndAssignments;

  const { data: apiCourse, isLoading } = courseQuery;
  const { refreshing, onRefresh } = useScreenRefresh([courseQuery]);

  const course: CourseView | undefined = useMemo(() => {
    if (apiCourse) {
      return mapCourseApiToView(apiCourse);
    }
    return undefined;
  }, [apiCourse]);

  const editInitialData = useMemo(() => {
    let defaultStatus: CourseStatus = "OPEN";
    if (apiCourse?.status) {
      defaultStatus = apiCourse.status;
    } else if (course?.catalogStatus === "active") {
      defaultStatus = "ACTIVE";
    }

    return {
      name: apiCourse?.name ?? course?.courseName ?? "",
      level: apiCourse?.level ?? "BASIC",
      capacity: apiCourse?.capacity ?? course?.capacity ?? 20,
      status: defaultStatus,
    };
  }, [apiCourse, course]);

  const announcementCourseTarget = useMemo(
    () =>
      course?.courseId ?? courseId
        ? courseTarget({
            courseId: (course?.courseId ?? courseId) as string,
            courseName: course?.courseName,
          })
        : null,
    [course?.courseId, course?.courseName, courseId],
  );
  const { scopes: announcementScopes } = useCourseAnnouncementScopes(
    announcementCourseTarget,
  );

  // Snapshot taken when the edit sheet opens: "before" for the suggestion.
  const editBaselineRef = useRef(editInitialData);

  const handleEditSuccess = (updatedCourse: CourseResponse) => {
    const activeId = course?.courseId ?? courseId;
    if (activeId) {
      void registerCourse(updatedCourse);
    }
    const before = editBaselineRef.current;
    if (activeId) {
      suggest(
        buildPostUpdateSuggestion({
          sourceScreen: "admin-course-detail",
          entityLabel: "khóa học",
          entityName: updatedCourse.name,
          target: courseTarget({ courseId: activeId, courseName: updatedCourse.name }),
          changes: diffFields([
            { label: "Tên khóa học", before: before.name, after: updatedCourse.name },
            {
              label: "Trình độ",
              before: CourseLevelLabel[before.level] ?? before.level,
              after: CourseLevelLabel[updatedCourse.level] ?? updatedCourse.level,
            },
            { label: "Sĩ số tối đa", before: before.capacity, after: updatedCourse.capacity },
            {
              label: "Trạng thái",
              before: CourseStatusLabel[before.status] ?? before.status,
              after: CourseStatusLabel[updatedCourse.status] ?? updatedCourse.status,
            },
          ]),
        }),
      );
    }
  };

  const handleCancelDelete = useCallback(() => {
    if (deleteAbortControllerRef.current) {
      deleteAbortControllerRef.current.abort();
      deleteAbortControllerRef.current = null;
    }
    setIsDeleting(false);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    const targetCourseId = course?.courseId ?? courseId;
    if (!targetCourseId) return;

    setIsDeleteDialogOpen(false);
    setIsDeleting(true);

    const abortController = new AbortController();
    deleteAbortControllerRef.current = abortController;

    try {
      await deleteCourse.mutateAsync({
        courseId: targetCourseId,
        signal: abortController.signal,
      });

      toast.show({
        message: "Xóa khóa học thành công",
        variant: "success",
      });

      router.back();
    } catch (error) {
      if ((error as { name?: string })?.name === "AbortError") {
        return;
      }
      const message =
        error instanceof Error ? error.message : "Đã có lỗi xảy ra khi xóa khóa học";
      toast.show({
        message,
        variant: "error",
      });
    } finally {
      setIsDeleting(false);
      deleteAbortControllerRef.current = null;
    }
  }, [course?.courseId, courseId, deleteCourse, router, toast]);

  const handleScheduleUpdate = useCallback(async (
    target: CourseScheduleView,
    request: import("../api/course.dto").CourseScheduleUpdateRequest,
    successMessage: string,
  ) => {
    const targetCourseId = course?.courseId ?? courseId;
    if (!targetCourseId) return;
    try {
      await updateSchedule.mutateAsync({
        courseId: targetCourseId,
        courseScheduleId: target.courseScheduleId,
        request,
      });
      toast.show({ message: successMessage, variant: "success" });
    } catch (error) {
      toast.show({ message: getApiErrorMessage(error, "Không thể cập nhật lịch học. Vui lòng thử lại."), variant: "error" });
    }
  }, [course?.courseId, courseId, toast, updateSchedule]);

  const handleToggleScheduleStatus = useCallback((target: CourseScheduleView) => {
    const nextStatus = target.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    const today = formatDateYMD(Date.now());
    if (!target.branchId || !target.weekday || !target.startTime || !target.endTime) return;
    void handleScheduleUpdate(
      target,
      {
        branchId: target.branchId,
        weekday: target.weekday as import("@/features/course/constants/schedule.constants").Weekday,
        startTime: target.startTime.slice(0, 5),
        endTime: target.endTime.slice(0, 5),
        sessionType: target.sessionType ?? "STANDARD",
        startDate: target.startDate,
        endDate: nextStatus === "INACTIVE"
          ? target.endDate ?? (target.startDate > today ? target.startDate : today)
          : null,
        status: nextStatus,
      },
      target.status === "ACTIVE" ? "Đã tạm dừng lịch học" : "Đã kích hoạt lịch học",
    );
  }, [handleScheduleUpdate]);

  const handleCancelScheduleDelete = useCallback(() => {
    scheduleDeleteAbortControllerRef.current?.abort();
    scheduleDeleteAbortControllerRef.current = null;
  }, []);

  const handleScheduleDelete = useCallback(async (target: CourseScheduleView) => {
    const targetCourseId = course?.courseId ?? courseId;
    if (!targetCourseId) return false;

    const abortController = new AbortController();
    scheduleDeleteAbortControllerRef.current = abortController;
    try {
      await deleteSchedule.mutateAsync({
        courseId: targetCourseId,
        courseScheduleId: target.courseScheduleId,
        signal: abortController.signal,
      });
      toast.show({ message: "Xóa lịch học thành công", variant: "success" });
      return true;
    } catch (error) {
      if ((error as { name?: string })?.name === "AbortError") return false;
      toast.show({ message: getApiErrorMessage(error, "Không thể xóa lịch học. Vui lòng thử lại."), variant: "error" });
      return false;
    } finally {
      scheduleDeleteAbortControllerRef.current = null;
    }
  }, [course?.courseId, courseId, deleteSchedule, toast]);

  return (
    <>
      <StackScreenLayout
        title={resolveDetailTitle(course, { fallback: "Khóa học" })}
        refreshing={refreshing}
        onRefresh={onRefresh}
        floatingContent={
          <>
            {course && canReadAnnouncementHistory ? (
              <FloatingActionButton
                icon={<Bullhorn />}
                accessibilityLabel="Thông báo của khóa học"
                bottomOffset={108}
                onPress={() =>
                  router.push(
                    announcementTargetHistoryHref(
                      "COURSE",
                      course.courseId,
                      "Thông báo của khóa học",
                    ),
                  )
                }
              />
            ) : null}
            <CourseActionButtons
            editTitle="Chỉnh sửa"
            editAccessibilityLabel="Chỉnh sửa khóa học"
            editDisabled={isReadOnly}
            onEditPress={
              canUpdateCourse
                ? () => {
                    editBaselineRef.current = editInitialData;
                    setIsEditSheetVisible(true);
                  }
                : undefined
            }
            onNotifyPress={
              announcementScopes.length > 0
                ? () => setIsScopeSheetOpen(true)
                : undefined
            }
            packageTitle="Gói học"
            packageAccessibilityLabel="Xem danh sách gói học"
            packageDisabled={!course}
            onPackagePress={() => {
              const targetId = course?.courseId ?? courseId;
              if (targetId) {
                router.push(asHref(`/courses/${targetId}/packages`));
              }
            }}
            onDeletePress={
              canDeleteCourse ? () => setIsDeleteDialogOpen(true) : undefined
            }
            deleteDisabled={isDeleting || isReadOnly}
          />
          </>
        }
      >
        <View style={styles.content}>
          <PostUpdateSuggestionCard suggestion={suggestion} onDismiss={dismiss} />
          {course ? (
            <CourseDetailContent
              course={course}
              topContent={
                isLoading && !apiCourse ? (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator size="small" color={Colors.light.primary} />
                  </View>
                ) : undefined
              }
              onOpenCoaches={() =>
                router.push(asHref(`/courses/${course.courseId}/members/coaches`))
              }
              onOpenAssistants={() =>
                router.push(asHref(`/courses/${course.courseId}/members/teaching-assistants`))
              }
              onOpenStudents={() =>
                router.push(asHref(`/courses/${course.courseId}/members/students`))
              }
              onOpenSchedules={(sessionType) =>
                router.push(
                  asHref(
                    sessionType
                      ? `/courses/${course.courseId}/schedules?sessionType=${sessionType}`
                      : `/courses/${course.courseId}/schedules`,
                  ),
                )
              }
              onEditSchedule={
                canOpenScheduleEditor
                  ? (schedule) =>
                      router.push(
                        asHref(
                          `/courses/${course.courseId}/schedules/${schedule.courseScheduleId}/edit`,
                        ),
                      )
                  : undefined
              }
              onToggleScheduleStatus={canUpdateCourse ? handleToggleScheduleStatus : undefined}
              onDeleteSchedule={canUpdateCourse ? handleScheduleDelete : undefined}
              onCancelScheduleDelete={canUpdateCourse ? handleCancelScheduleDelete : undefined}
              scheduleDeletePending={deleteSchedule.isPending}
              scheduleActionPending={updateSchedule.isPending}
            />
          ) : (
            <CourseDetailSkeleton />
          )}
        </View>
      </StackScreenLayout>

      <CourseAnnouncementScopeSheet
        visible={isScopeSheetOpen}
        courseId={course?.courseId ?? courseId ?? ""}
        courseName={course?.courseName}
        scopes={announcementScopes}
        onClose={() => setIsScopeSheetOpen(false)}
      />

      <CourseEditSheet
        visible={isEditSheetVisible}
        courseId={course?.courseId ?? courseId ?? ""}
        initialData={editInitialData}
        onClose={() => setIsEditSheetVisible(false)}
        onSuccess={handleEditSuccess}
      />

      <ConfirmationDialog requiresNetwork
        visible={isDeleteDialogOpen}
        title="Xóa khóa học"
        description={`Bạn có chắc chắn muốn xóa khóa học "${course?.courseName ?? 'này'}" không? Thao tác này không thể hoàn tác.`}
        confirmLabel="Xóa"
        cancelLabel="Hủy"
        confirmVariant="danger"
        onCancel={() => setIsDeleteDialogOpen(false)}
        onConfirm={handleConfirmDelete}
      />

      <CancellableLoadingOverlay
        visible={isDeleting}
        message="Đang xóa khóa học..."
        cancelLabel="Hủy"
        onCancel={handleCancelDelete}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 140,
  },
  loadingContainer: {
    paddingVertical: 48,
    alignItems: "center",
    justifyContent: "center",
  },
});
