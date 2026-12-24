import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Bullhorn, Pause, Trash6 } from "reicon-react-native";
import { ClassSessionDetailSkeleton } from "../components/ClassSessionSkeletons";

import {
  AnnouncementHistoryMenuItem,
  classSessionTarget,
  useAnnouncementAction,
} from "@/features/announcement";
import {
  selectCurrentPersonId,
  useAuthStore,
} from "@/features/authentication/store/auth.store";
import { usePermissions } from "@/features/authorization";
import {
  formatLeaveDeadlineMessage,
  isLeaveRequestExpired,
} from "@/features/leave-request/domain/leaveDeadline";
import { asHref } from "@/features/student-commerce/utils/studentCommerceUtils";
import { getApiErrorMessage } from "@/infrastructure/http/httpError";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AppIcon } from "@/shared/ui/AppIcon";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import {
  FloatingActionBar,
  type FloatingActionItem,
} from "@/shared/ui/FloatingActionBar";
import { FloatingActionButton } from "@/shared/ui/FloatingActionButton";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import { Colors, radii } from "@/theme";

import {
  CourseCapacityCard,
  LearningProgressSection,
  SessionInfoSection,
  SessionSummaryCard,
} from "../components/SessionDetailSections";
import { SessionStatusLabel } from "../constants/class-session.constants";
import { getSessionDetailAccess } from "../domain/sessionDetailAccess";
import { buildSessionDetailView } from "../domain/sessionDetailView";
import {
  useCancelClassSession,
  useClassSessionDetail,
  useDeleteClassSession,
} from "../queries/classSessionQueries";

function StateCard({
  title,
  description,
  onRetry,
}: {
  title: string;
  description: string;
  onRetry?: () => void;
}) {
  return (
    <View style={styles.stateCard}>
      <ThemedText type="body" style={styles.stateTitle}>
        {title}
      </ThemedText>
      <ThemedText type="bodySmall" style={styles.stateDescription}>
        {description}
      </ThemedText>
      {onRetry ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Thử lại"
          onPress={onRetry}
          style={({ pressed }) => [
            styles.retryButton,
            pressed ? styles.pressed : null,
          ]}
        >
          <ThemedText type="bodySmall" style={styles.retryText}>
            Thử lại
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

export function ClassSessionDetailScreen({
  classSessionId,
}: {
  classSessionId?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const permissions = usePermissions();
  const personId = useAuthStore(selectCurrentPersonId);
  const sessionQuery = useClassSessionDetail(classSessionId);
  const cancelSession = useCancelClassSession();
  const deleteSession = useDeleteClassSession();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const session = sessionQuery.data;
  const view = useMemo(
    () => (session ? buildSessionDetailView(session) : null),
    [session],
  );
  const access = getSessionDetailAccess(
    permissions,
    session?.capabilities,
    session?.status,
  );
  const announcementTargets = useMemo(
    () =>
      session && classSessionId
        ? [
            classSessionTarget({
              classSessionId,
              courseName: session.course.name,
              sessionDate: session.sessionDate,
              startTime: session.startTime,
              endTime: session.endTime,
              statusLabel: SessionStatusLabel[session.status] ?? session.status,
            }),
          ]
        : [],
    [classSessionId, session],
  );
  const announce = useAnnouncementAction({
    sourceScreen: "class-session-detail",
    targets: announcementTargets,
    enabled: announcementTargets.length > 0,
  });
  const announceOpen = announce.open;
  const canAnnounce = announce.canSend;

  const actions = useMemo<FloatingActionItem[]>(() => {
    if (!session || !classSessionId) return [];
    const items: FloatingActionItem[] = [];
    if (access.canEvaluate) {
      items.push({
        key: "evaluate",
        label: "Đánh giá",
        variant: "outline",
        onPress: () =>
          router.push(asHref(`/class-sessions/${classSessionId}/attendance`)),
      });
    }
    if (access.canRequestLeave) {
      const expired = isLeaveRequestExpired(session.sessionDate);
      items.push({
        key: "request-leave",
        label: "Xin nghỉ phép",
        variant: expired ? "ghost" : "primary",
        flex: 1.3,
        style: expired
          ? { backgroundColor: Colors.light.backgroundSelected, borderWidth: 0 }
          : undefined,
        textStyle: expired ? { color: Colors.light.textSecondary } : undefined,
        onPress: () => {
          if (expired) {
            toast.show({
              message: formatLeaveDeadlineMessage(session.sessionDate),
              variant: "warning",
            });
            return;
          }
          const query = new URLSearchParams({
            classSessionId,
            courseName: session.course.name,
            sessionDate: session.sessionDate,
            startTime: session.startTime,
            endTime: session.endTime,
            locationName: "Sân tập TaekLink",
            ...(personId ? { personId } : {}),
          });
          router.push(
            asHref(`/account/leave-requests/new?${query.toString()}`),
          );
        },
      });
    }
    if (access.canCancel) {
      items.push({
        key: "pause",
        label: "",
        accessibilityLabel: "Tạm dừng buổi tập",
        requiresNetwork: true,
        variant: "ghost",
        flex: 0,
        icon: (
          <AppIcon icon={<Pause />} size={28} color={Colors.light.warning} />
        ),
        style: {
          width: 44,
          minWidth: 44,
          paddingHorizontal: 0,
          backgroundColor: "transparent",
          borderWidth: 0,
        },
        onPress: () => setConfirmCancel(true),
      });
    }
    return items;
  }, [
    access.canCancel,
    access.canEvaluate,
    access.canRequestLeave,
    canAnnounce,
    announceOpen,
    classSessionId,
    personId,
    router,
    session,
    toast,
  ]);

  const handleCancel = () => {
    if (!classSessionId) return;
    cancelSession.mutate(classSessionId, {
      onSuccess: () => {
        setConfirmCancel(false);
        toast.show({ message: "Đã tạm dừng buổi tập.", variant: "success" });
      },
      onError: (err) => {
        setConfirmCancel(false);
        toast.show({
          message: getApiErrorMessage(err, "Không thể tạm dừng buổi tập."),
          variant: "error",
        });
      },
    });
  };

  const handleDelete = () => {
    if (!classSessionId) return;
    deleteSession.mutate(classSessionId, {
      onSuccess: () => {
        setConfirmDelete(false);
        toast.show({ message: "Đã xóa buổi tập.", variant: "success" });
        router.back();
      },
      onError: () => {
        setConfirmDelete(false);
        toast.show({
          message: "Không thể xóa buổi tập. Vui lòng thử lại.",
          variant: "error",
        });
      },
    });
  };

  return (
    <>
      <StackScreenLayout
        title="Chi tiết buổi tập"
        refreshing={sessionQuery.isRefetching}
        onRefresh={() => void sessionQuery.refetch()}
        floatingContent={
          view && actions.length > 0 ? (
            <FloatingActionBar actions={actions} />
          ) : undefined
        }
      >
        <View
          style={[
            styles.content,
            actions.length === 0 ? styles.contentNoBar : null,
          ]}
        >
          {!classSessionId ? (
            <StateCard
              title="Không tìm thấy buổi tập"
              description="Thiếu mã buổi tập để tải chi tiết."
            />
          ) : sessionQuery.isLoading ? (
            <ClassSessionDetailSkeleton />
          ) : sessionQuery.isError ? (
            <StateCard
              title="Không thể tải chi tiết buổi tập"
              description="Đã xảy ra lỗi trong quá trình tải dữ liệu. Vui lòng thử lại."
              onRetry={() => void sessionQuery.refetch()}
            />
          ) : !view ? (
            <StateCard
              title="Không tìm thấy buổi tập"
              description="Buổi tập này không còn tồn tại hoặc bạn không có quyền truy cập."
            />
          ) : (
            <>
              <SessionSummaryCard view={view} />
              <SessionInfoSection view={view} />
              <LearningProgressSection view={view} />
              <CourseCapacityCard view={view} />
              <AnnouncementHistoryMenuItem
                standalone
                targetType="CLASS_SESSION"
                targetId={classSessionId}
                title="Thông báo của buổi tập"
              />
            </>
          )}
        </View>
        <ConfirmationDialog
          requiresNetwork
          visible={confirmCancel}
          title="Tạm dừng buổi tập"
          description="Buổi tập sẽ chuyển sang trạng thái tạm dừng (CANCELLED). Bạn có chắc chắn muốn tiếp tục?"
          confirmLabel="Tạm dừng"
          confirmVariant="primary"
          pending={cancelSession.isPending}
          onCancel={() => setConfirmCancel(false)}
          onConfirm={handleCancel}
        />
        <ConfirmationDialog
          requiresNetwork
          visible={confirmDelete}
          title="Xóa buổi tập"
          description="Buổi tập sẽ bị xóa và không thể khôi phục. Bạn có chắc chắn muốn tiếp tục?"
          confirmLabel="Xóa"
          confirmVariant="danger"
          pending={deleteSession.isPending}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={handleDelete}
        />
      </StackScreenLayout>
      {session && (access.canDelete || canAnnounce) ? (
        <FloatingActionButton
          accessibilityLabel="Thao tác buổi tập"
          icon={
            <View style={styles.fabInfoIcon}>
              <View style={styles.fabInfoDot} />
              <View style={styles.fabInfoStem} />
            </View>
          }
          bottomOffset={actions.length > 0 ? 108 : 24}
          actions={[
            ...(canAnnounce
              ? [
                  {
                    id: "announce",
                    requiresNetwork: true,
                    label: "Gửi thông báo",
                    icon: (
                      <AppIcon
                        icon={<Bullhorn />}
                        size={22}
                        color={Colors.light.primary}
                      />
                    ),
                    onPress: announceOpen,
                  },
                ]
              : []),
            ...(access.canDelete
              ? [
                  {
                    id: "delete",
                    requiresNetwork: true,
                    label: "Xóa hẳn buổi tập",
                    destructive: true,
                    icon: (
                      <AppIcon
                        icon={<Trash6 />}
                        size={22}
                        color={Colors.light.error}
                      />
                    ),
                    onPress: () => setConfirmDelete(true),
                  },
                ]
              : []),
          ]}
        />
      ) : null}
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
  contentNoBar: { paddingBottom: 32 },
  fabInfoIcon: { alignItems: "center", justifyContent: "center", gap: 3 },
  fabInfoDot: {
    width: 4.5,
    height: 4.5,
    borderRadius: radii.pill,
    backgroundColor: Colors.light.surface,
  },
  fabInfoStem: {
    width: 4,
    height: 12,
    borderRadius: radii.pill,
    backgroundColor: Colors.light.surface,
  },
  stateCard: {
    minHeight: 220,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 20,
    borderRadius: radii.md,
    backgroundColor: Colors.light.surface,
  },
  stateTitle: { color: Colors.light.text, textAlign: "center" },
  stateDescription: { color: Colors.light.textSecondary, textAlign: "center" },
  retryButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
    borderRadius: radii.md,
    backgroundColor: Colors.light.primary,
    marginTop: 6,
  },
  retryText: { color: Colors.light.surface, fontWeight: "600" },
  pressed: { opacity: 0.75 },
});
