import { useCallback, useMemo, useState } from "react";
import { useRouter, type Href } from "expo-router";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";
import { Plus } from "reicon-react-native";

import type { TrialRegistrationStatus } from "@/contract/java-enums";
import { Permission, useCan } from "@/features/authorization";
import { useClassSessionDetail } from "@/features/class-session/queries/classSessionQueries";
import type { TrialRegistrationListItem } from "@/features/crm/api/crm.api";
import {
  useTrialRegistrationsQuery,
  useUpdateTrialRegistrationMutation,
} from "@/features/crm/queries/crm.queries";
import { getApiErrorMessage } from "@/infrastructure/http/httpError";
import { DefaultHeaderActions } from "@/routes/navigation/components/DefaultHeaderActions";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AppIcon } from "@/shared/ui/AppIcon";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast/ToastProvider";
import { AdminEmptyState } from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors } from "@/theme";

import type { EvaluationStudent } from "../api/session-attendance.dto";
import { AttendanceListSkeleton } from "../components/SessionAttendanceSkeletons";
import { StudentAttendanceCard } from "../components/StudentAttendanceCard";
import type { AttendanceStatus } from "../constants/session-attendance.constants";
import { TrialStatusLabel } from "../domain/supplementAttendanceAdapter";

function mapTrialStatusToAttendanceStatus(
  status: TrialRegistrationStatus,
): AttendanceStatus | null {
  if (status === "ATTENDED") return "PRESENT";
  if (status === "NO_SHOW") return "ABSENT";
  if (status === "CANCELLED") return "EXCUSED";
  return null;
}

function mapAttendanceStatusToTrialStatus(
  status: AttendanceStatus,
): TrialRegistrationStatus {
  if (status === "ABSENT") return "NO_SHOW";
  if (status === "EXCUSED") return "CANCELLED";
  return "ATTENDED";
}

function toEvaluationStudent(
  item: TrialRegistrationListItem,
): EvaluationStudent {
  const attendanceStatus = mapTrialStatusToAttendanceStatus(item.status);
  return {
    studentEnrollment: null,
    studentPerson: {
      personId: item.leadId,
      fullName: item.leadFullName,
      personCode: item.leadPhoneNumber ?? "Học viên tập thử",
      currentBelt: null,
    },
    attendance: attendanceStatus
      ? {
          sessionAttendanceId: item.trialRegistrationId,
          checkInTime: item.checkedInAt,
          attendanceStatus,
          evaluationStatus: "PENDING",
          note: null,
        }
      : null,
    recorded: attendanceStatus !== null,
  };
}

export function SessionTrialStudentsScreen({
  classSessionId,
}: {
  classSessionId?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const canReadTrials = useCan(Permission.TRIAL_REGISTRATION_READ);
  const canCreateTrials = useCan(Permission.TRIAL_REGISTRATION_CREATE);
  const canUpdateTrials = useCan(Permission.TRIAL_REGISTRATION_UPDATE);
  const [updatingTrialId, setUpdatingTrialId] = useState<string | null>(null);

  const sessionQuery = useClassSessionDetail(classSessionId);
  const session = sessionQuery.data;

  const trialsQuery = useTrialRegistrationsQuery(
    {
      courseId: session?.course.courseId,
      fromDate: session?.sessionDate,
      toDate: session?.sessionDate,
      size: 100,
    },
    Boolean(canReadTrials && session?.course.courseId && session?.sessionDate),
  );
  const updateTrialMutation = useUpdateTrialRegistrationMutation();

  const sessionTrials = useMemo(
    () =>
      (trialsQuery.data?.content ?? []).filter(
        (item) => item.classSessionId === classSessionId,
      ),
    [classSessionId, trialsQuery.data?.content],
  );

  const handleUpdateAttendanceStatus = useCallback(
    async (
      item: TrialRegistrationListItem,
      nextAttendanceStatus: AttendanceStatus,
    ): Promise<boolean> => {
      const nextTrialStatus =
        mapAttendanceStatusToTrialStatus(nextAttendanceStatus);
      if (item.status === nextTrialStatus) return true;
      setUpdatingTrialId(item.trialRegistrationId);
      try {
        await updateTrialMutation.mutateAsync({
          id: item.trialRegistrationId,
          payload: {
            classSessionId: item.classSessionId,
            coachPersonId: item.coachPersonId,
            status: nextTrialStatus,
            checkedInAt:
              nextTrialStatus === "ATTENDED"
                ? (item.checkedInAt ?? new Date().toISOString())
                : null,
            coachFeedback: null,
            outcomeNote: null,
          },
        });
        toast.show({
          message: "Đã cập nhật điểm danh học viên tập thử.",
          variant: "success",
        });
        return true;
      } catch (error) {
        toast.show({
          message: getApiErrorMessage(
            error,
            "Không thể cập nhật điểm danh học viên tập thử.",
          ),
          variant: "error",
        });
        return false;
      } finally {
        setUpdatingTrialId(null);
      }
    },
    [toast, updateTrialMutation],
  );

  const isLoading = sessionQuery.isPending || trialsQuery.isPending;

  return (
    <StackScreenLayout
      title="Học viên tập thử"
      scrollEnabled={false}
      rightActions={<DefaultHeaderActions />}
      floatingContent={
        classSessionId && canCreateTrials ? (
          <FloatingActionBar
            actions={[
              {
                key: "add-trial",
                label: "Thêm học viên tập thử",
                requiresNetwork: true,
                variant: "primary",
                accessibilityLabel: "Thêm học viên tập thử",
                icon: (
                  <AppIcon icon={<Plus />} size={20} color={Colors.light.surface} />
                ),
                onPress: () =>
                  router.push({
                    pathname:
                      "/class-sessions/[classSessionId]/supplement-attendance",
                    params: { classSessionId, participantKind: "lead" },
                  } as Href),
              },
            ]}
          />
        ) : undefined
      }
    >
      {!classSessionId ? (
        <View style={styles.centerBox}>
          <ThemedText type="body" style={styles.emptyTitle}>
            Thiếu mã buổi tập
          </ThemedText>
        </View>
      ) : isLoading ? (
        <View style={styles.skeletonWrap}>
          <AttendanceListSkeleton count={4} />
        </View>
      ) : (
        <FlatList
          data={sessionTrials}
          keyExtractor={(item) => item.trialRegistrationId}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={trialsQuery.isRefetching}
              onRefresh={async () => {
                await trialsQuery.refetch();
              }}
              colors={[Colors.light.primary]}
              tintColor={Colors.light.primary}
            />
          }
          ListHeaderComponent={
            <View style={styles.sectionHeader}>
              <ThemedText type="title" style={styles.sectionTitle}>
                Danh sách tập thử ({sessionTrials.length})
              </ThemedText>
              <ThemedText type="caption" style={styles.sectionHint}>
                {canUpdateTrials ? "Chạm để điểm danh" : "Chỉ có quyền xem"}
              </ThemedText>
            </View>
          }
          renderItem={({ item }) => (
            <StudentAttendanceCard
              item={toEvaluationStudent(item)}
              canCreate={canUpdateTrials}
              canUpdate={canUpdateTrials}
              isPending={updatingTrialId === item.trialRegistrationId}
              metaText={`${item.leadPhoneNumber ?? "Chưa có SĐT"} · ${TrialStatusLabel[item.status] ?? item.status}`}
              showEvaluation={false}
              onUpdateAttendanceStatus={(nextStatus) =>
                handleUpdateAttendanceStatus(item, nextStatus)
              }
              onUpdateEvaluationStatus={async () => false}
              onOpenEvaluationNote={() => {}}
            />
          )}
          ListEmptyComponent={
            <AdminEmptyState message="Chưa có học viên tập thử nào trong buổi học này." />
          }
          contentContainerStyle={styles.listContent}
        />
      )}
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  listContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 120,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 12,
  },
  sectionTitle: {
    flex: 1,
    color: Colors.light.text,
  },
  sectionHint: {
    color: Colors.light.textSecondary,
  },
  centerBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 16,
    gap: 12,
  },
  skeletonWrap: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  loadingText: {
    color: Colors.light.textSecondary,
    textAlign: "center",
  },
  emptyTitle: {
    color: Colors.light.text,
    fontWeight: "700",
    textAlign: "center",
  },
});
