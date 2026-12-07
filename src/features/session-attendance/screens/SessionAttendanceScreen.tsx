import { useCallback, useMemo, useState } from "react";
import { useRouter, type Href } from "expo-router";
import { FaceScanSquare, Plus } from "reicon-react-native";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";

import type { TrialRegistrationStatus } from "@/contract/java-enums";
import { Permission, useCan } from "@/features/authorization";
import type { TrialRegistrationListItem } from "@/features/crm/api/crm.api";
import {
  useTrialRegistrationsQuery,
  useUpdateTrialRegistrationMutation,
} from "@/features/crm/queries/crm.queries";
import { getApiErrorMessage } from "@/infrastructure/http/httpError";
import { DefaultHeaderActions } from "@/routes/navigation/components/DefaultHeaderActions";
import { HeaderActionButton } from "@/routes/navigation/components/HeaderActionButton";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AppIcon } from "@/shared/ui/AppIcon";
import { FloatingActionButton } from "@/shared/ui/FloatingActionButton";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast/ToastProvider";
import { Colors, activeEffect, effects, radii } from "@/theme";

import type { EvaluationStudent } from "../api/session-attendance.dto";
import { AttendanceToolbar } from "../components/AttendanceToolbar";
import { ClassSessionOverviewCard } from "../components/ClassSessionOverviewCard";
import { EvaluationNoteSheet } from "../components/EvaluationNoteSheet";
import { StudentAttendanceCard } from "../components/StudentAttendanceCard";
import { TrialRegistrationsSheet } from "../components/TrialRegistrationsSheet";
import type { EvaluationStatus } from "../constants/session-attendance.constants";
import type {
  AttendanceFilter,
  BeltFilter,
  BeltSort,
} from "../domain/sessionAttendancePresentation";
import {
  filterAndSortStudents,
  getEvaluationStudentKey,
  getEvaluationStudentPerson,
  getAvailableBelts,
} from "../domain/sessionAttendancePresentation";
import { useSessionAttendance } from "../hooks/useSessionAttendance";

export function SessionAttendanceScreen({
  classSessionId,
}: {
  classSessionId?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const canCreate = useCan(Permission.SESSION_ATTENDANCE_CREATE);
  const canUpdate = useCan(Permission.SESSION_ATTENDANCE_UPDATE);
  const canReadTrials = useCan(Permission.TRIAL_REGISTRATION_READ);
  const canCreateTrials = useCan(Permission.TRIAL_REGISTRATION_CREATE);
  const canUpdateTrials = useCan(Permission.TRIAL_REGISTRATION_UPDATE);
  const [trialSheetOpen, setTrialSheetOpen] = useState(false);
  const [updatingTrialId, setUpdatingTrialId] = useState<string | null>(null);
  const [attendanceFilter, setAttendanceFilter] =
    useState<AttendanceFilter>("ALL");
  const [beltFilter, setBeltFilter] = useState<BeltFilter>("ALL");
  const [beltSort, setBeltSort] = useState<BeltSort>("ASC");
  const [evaluationTargetId, setEvaluationTargetId] = useState<string | null>(
    null,
  );
  const handleUpdateError = useCallback(
    (message?: string) => {
      toast.show({
        message:
          message ||
          "Không thể cập nhật điểm danh hoặc đánh giá. Vui lòng thử lại.",
        variant: "error",
      });
    },
    [toast],
  );
  const {
    data,
    isLoading,
    isError,
    refetch,
    isRefetching,
    students,
    stats,
    pendingStudentIds,
    updateAttendanceStatus,
    updateEvaluationStatus,
  } = useSessionAttendance({
    classSessionId,
    onUpdateError: handleUpdateError,
  });

  const updateTrialMutation = useUpdateTrialRegistrationMutation();
  const trialsQuery = useTrialRegistrationsQuery(
    {
      courseId: data?.classSession.course.courseId,
      fromDate: data?.classSession.sessionDate,
      toDate: data?.classSession.sessionDate,
      size: 100,
    },
    Boolean(
      canReadTrials &&
        data?.classSession.course.courseId &&
        data?.classSession.sessionDate,
    ),
  );
  const sessionTrials = useMemo(
    () =>
      (trialsQuery.data?.content ?? []).filter(
        (item) => item.classSessionId === classSessionId,
      ),
    [classSessionId, trialsQuery.data?.content],
  );

  const handleUpdateTrialStatus = useCallback(
    async (
      item: TrialRegistrationListItem,
      nextStatus: TrialRegistrationStatus,
    ) => {
      if (item.status === nextStatus) return;
      setUpdatingTrialId(item.trialRegistrationId);
      try {
        await updateTrialMutation.mutateAsync({
          id: item.trialRegistrationId,
          payload: {
            classSessionId: item.classSessionId,
            coachPersonId: item.coachPersonId,
            status: nextStatus,
            checkedInAt:
              nextStatus === "ATTENDED"
                ? (item.checkedInAt ?? new Date().toISOString())
                : null,
            coachFeedback: null,
            outcomeNote: null,
          },
        });
        toast.show({
          message: "Đã cập nhật trạng thái tập thử.",
          variant: "success",
        });
      } catch (error) {
        toast.show({
          message: getApiErrorMessage(
            error,
            "Không thể cập nhật trạng thái tập thử.",
          ),
          variant: "error",
        });
      } finally {
        setUpdatingTrialId(null);
      }
    },
    [toast, updateTrialMutation],
  );

  const availableBelts = useMemo(() => getAvailableBelts(students), [students]);
  const hasUnknownBelt = useMemo(
    () =>
      students.some(
        (student) => !getEvaluationStudentPerson(student)?.currentBelt,
      ),
    [students],
  );
  const visibleStudents = useMemo(
    () =>
      filterAndSortStudents(students, attendanceFilter, beltFilter, beltSort),
    [attendanceFilter, beltFilter, beltSort, students],
  );
  const evaluationTarget = useMemo(
    () =>
      students.find(
        (student) =>
          getEvaluationStudentKey(student) === evaluationTargetId,
      ) ?? null,
    [evaluationTargetId, students],
  );

  const saveEvaluationNote = useCallback(
    async (status: EvaluationStatus, note: string | null) => {
      if (!evaluationTarget) return false;
      const saved = await updateEvaluationStatus(
        getEvaluationStudentKey(evaluationTarget),
        status,
        note,
      );
      if (saved) {
        toast.show({
          message: "Đã lưu nhận xét buổi học.",
          variant: "success",
        });
      }
      return saved;
    },
    [evaluationTarget, toast, updateEvaluationStatus],
  );

  return (
    <StackScreenLayout
      title="Đánh giá"
      scrollEnabled={false}
      floatingContent={
        classSessionId && canCreate ? (
          <FloatingActionButton
            icon={<Plus />}
            label="Bổ sung"
            accessibilityLabel="Bổ sung điểm danh học viên tập thử"
            testID="session-attendance-supplement-button"
            onPress={() =>
              router.push({
                pathname: "/class-sessions/[classSessionId]/supplement-attendance",
                params: { classSessionId },
              })
            }
          />
        ) : null
      }
      rightActions={
        <>
          <HeaderActionButton
            icon={<FaceScanSquare />}
            label="Quét khuôn mặt"
            onPress={() =>
              router.navigate({
                pathname: "/check-in",
                params: classSessionId
                  ? { returnToClassSessionId: classSessionId }
                  : undefined,
              })
            }
            testID="session-attendance-face-scan-button"
          />
          <DefaultHeaderActions />
        </>
      }
    >
      {!classSessionId ? (
        <View style={styles.centerBox}>
          <ThemedText type="body" style={styles.emptyTitle}>
            Thiếu mã buổi tập
          </ThemedText>
        </View>
      ) : isLoading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={Colors.light.primary} />
          <ThemedText type="bodySmall" style={styles.loadingText}>
            Đang tải dữ liệu buổi tập...
          </ThemedText>
        </View>
      ) : isError || !data ? (
        <View style={styles.centerBox}>
          <ThemedText type="body" style={styles.emptyTitle}>
            Không thể tải thông tin buổi tập
          </ThemedText>
          <ThemedText type="bodySmall" style={styles.emptyDescription}>
            Đã xảy ra lỗi kết nối. Vui lòng thử lại.
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Thử lại"
            onPress={() => refetch()}
            style={({ pressed }) => [
              styles.retryButton,
              activeEffect(pressed, "pressedScale"),
            ]}
          >
            <ThemedText type="bodySmall" style={styles.retryText}>
              Thử lại
            </ThemedText>
          </Pressable>
        </View>
      ) : (
        <>
          <FlatList
            data={visibleStudents}
            extraData={pendingStudentIds}
            keyExtractor={getEvaluationStudentKey}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={async () => {
                  await refetch();
                }}
                colors={[Colors.light.primary]}
                tintColor={Colors.light.primary}
              />
            }
            ListHeaderComponent={
              <View style={styles.headerWrap}>
                <ClassSessionOverviewCard
                  classSession={data.classSession}
                  stats={stats}
                  trialCount={sessionTrials.length}
                  onManageTrials={
                    canReadTrials ? () => setTrialSheetOpen(true) : undefined
                  }
                />
                <AttendanceToolbar
                  attendanceFilter={attendanceFilter}
                  beltFilter={beltFilter}
                  availableBelts={availableBelts}
                  hasUnknownBelt={hasUnknownBelt}
                  beltSort={beltSort}
                  onAttendanceFilterChange={setAttendanceFilter}
                  onBeltFilterChange={setBeltFilter}
                  onBeltSortChange={() =>
                    setBeltSort((current) =>
                      current === "ASC" ? "DESC" : "ASC",
                    )
                  }
                />
                <View style={styles.sectionHeader}>
                  <ThemedText type="title" style={styles.sectionTitle}>
                    Danh sách võ sinh ({visibleStudents.length}/
                    {students.length})
                  </ThemedText>
                  <ThemedText type="caption" style={styles.sectionHint}>
                    {canCreate || canUpdate
                      ? "Chạm để cập nhật"
                      : "Chỉ có quyền xem"}
                  </ThemedText>
                </View>
              </View>
            }
            renderItem={({ item }: { item: EvaluationStudent }) => {
              const studentKey = getEvaluationStudentKey(item);
              return (
                <StudentAttendanceCard
                  item={item}
                  canCreate={canCreate}
                  canUpdate={canUpdate}
                  isPending={pendingStudentIds.has(studentKey)}
                  onUpdateAttendanceStatus={(newStatus) =>
                    updateAttendanceStatus(studentKey, newStatus)
                  }
                  onUpdateEvaluationStatus={(newStatus) =>
                    updateEvaluationStatus(studentKey, newStatus)
                  }
                  onOpenEvaluationNote={() =>
                    setEvaluationTargetId(studentKey)
                  }
                />
              );
            }}
            ListEmptyComponent={
              <View style={styles.emptyListBox}>
                <ThemedText type="body" style={styles.emptyTitle}>
                  {students.length === 0
                    ? "Chưa có học viên nào trong lớp"
                    : "Không có học viên phù hợp bộ lọc"}
                </ThemedText>
                <ThemedText type="bodySmall" style={styles.emptyDescription}>
                  {students.length === 0
                    ? "Lớp học này hiện chưa có học viên đăng ký hoạt động."
                    : "Hãy đổi trạng thái điểm danh hoặc cấp đai đang lọc."}
                </ThemedText>
              </View>
            }
            contentContainerStyle={styles.listContent}
          />

          <EvaluationNoteSheet
            student={evaluationTarget}
            visible={Boolean(evaluationTarget)}
            saving={
              evaluationTarget
                ? pendingStudentIds.has(
                    getEvaluationStudentKey(evaluationTarget),
                  )
                : false
            }
            onClose={() => setEvaluationTargetId(null)}
            onSave={saveEvaluationNote}
          />

          <TrialRegistrationsSheet
            visible={trialSheetOpen}
            trials={sessionTrials}
            canUpdate={canUpdateTrials}
            canCreate={canCreateTrials}
            updatingId={updatingTrialId}
            onClose={() => setTrialSheetOpen(false)}
            onUpdateStatus={handleUpdateTrialStatus}
            onOpenLead={(leadId) =>
              router.push(`/marketing/leads/${leadId}` as Href)
            }
            onAddTrial={() => {
              if (!classSessionId) return;
              router.push({
                pathname: "/class-sessions/[classSessionId]/supplement-attendance",
                params: { classSessionId, participantKind: "lead" },
              } as Href);
            }}
          />
        </>
      )}
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  listContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 108,
  },
  headerWrap: { gap: 20, marginBottom: 12 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  sectionTitle: { flex: 1, color: Colors.light.text },
  sectionHint: { color: Colors.light.textSecondary },
  centerBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 16,
    gap: 12,
  },
  loadingText: { color: Colors.light.textSecondary, textAlign: "center" },
  emptyTitle: {
    color: Colors.light.text,
    fontWeight: "700",
    textAlign: "center",
  },
  emptyDescription: { color: Colors.light.textSecondary, textAlign: "center" },
  retryButton: {
    minHeight: 44,
    marginTop: 8,
    justifyContent: "center",
    paddingHorizontal: 18,
    backgroundColor: Colors.light.primary,
    borderRadius: radii.md,
  },
  retryText: { color: Colors.light.surface, fontWeight: "600" },
  emptyListBox: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 36,
    gap: 8,
  },
});
