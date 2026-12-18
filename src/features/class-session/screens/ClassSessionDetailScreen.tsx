import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { Bullhorn, Trash6 } from "reicon-react-native";

import {
  AnnouncementHistoryMenuItem,
  classSessionTarget,
  useAnnouncementAction,
} from "@/features/announcement";
import { selectCurrentPersonId, useAuthStore } from "@/features/authentication/store/auth.store";
import { Permission, usePermissions } from "@/features/authorization";
import { isLeaveRequestExpired, formatLeaveDeadlineMessage } from "@/features/leave-request/domain/leaveDeadline";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { asHref } from "@/features/student-commerce/utils/studentCommerceUtils";
import { AppIcon } from "@/shared/ui/AppIcon";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { FloatingActionBar, type FloatingActionItem } from "@/shared/ui/FloatingActionBar";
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
import { useClassSessionDetail, useDeleteClassSession } from "../queries/classSessionQueries";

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
          style={({ pressed }) => [styles.retryButton, pressed ? styles.pressed : null]}
        >
          <ThemedText type="bodySmall" style={styles.retryText}>
            Thử lại
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

export function ClassSessionDetailScreen({ classSessionId }: { classSessionId?: string }) {
  const router = useRouter();
  const toast = useToast();
  const permissions = usePermissions();
  const personId = useAuthStore(selectCurrentPersonId);
  const sessionQuery = useClassSessionDetail(classSessionId);
  const deleteSession = useDeleteClassSession();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const session = sessionQuery.data;
  const view = useMemo(() => (session ? buildSessionDetailView(session) : null), [session]);
  const access = getSessionDetailAccess(permissions);
  const canDelete = Boolean(permissions?.includes(Permission.CLASS_SESSION_DELETE));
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
        onPress: () => router.push(asHref(`/class-sessions/${classSessionId}/attendance`)),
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
            toast.show({ message: formatLeaveDeadlineMessage(session.sessionDate), variant: "warning" });
            return;
          }
          const query = new URLSearchParams({
            classSessionId,
            courseName: session.course.name,
            sessionDate: session.sessionDate,
            startTime: session.startTime,
            endTime: session.endTime,
            locationName: "Sân tập Taekwondo Văn Quán",
            ...(personId ? { personId } : {}),
          });
          router.push(asHref(`/account/leave-requests/new?${query.toString()}`));
        },
      });
    }
    if (canAnnounce) {
      items.push({
        key: "notify",
        label: "",
        accessibilityLabel: "Gửi thông báo cho buổi tập",
        variant: "ghost",
        flex: 0,
        icon: <AppIcon icon={<Bullhorn />} size={26} color={Colors.light.primary} />,
        style: { width: 44, minWidth: 44, paddingHorizontal: 0, backgroundColor: "transparent", borderWidth: 0 },
        onPress: announceOpen,
      });
    }
    if (canDelete) {
      items.push({
        key: "delete",
        label: "",
        accessibilityLabel: "Xóa buổi tập",
        variant: "ghost",
        flex: 0,
        icon: <AppIcon icon={<Trash6 />} size={30} color={Colors.light.error} />,
        style: { width: 44, minWidth: 44, paddingHorizontal: 0, backgroundColor: "transparent", borderWidth: 0 },
        onPress: () => setConfirmDelete(true),
      });
    }
    return items;
  }, [access.canEvaluate, access.canRequestLeave, canAnnounce, announceOpen, canDelete, classSessionId, personId, router, session, toast]);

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
        toast.show({ message: "Không thể xóa buổi tập. Vui lòng thử lại.", variant: "error" });
      },
    });
  };

  return (
    <StackScreenLayout
      title="Chi tiết buổi tập"
      refreshing={sessionQuery.isRefetching}
      onRefresh={() => void sessionQuery.refetch()}
      floatingContent={
        view && actions.length > 0 ? <FloatingActionBar actions={actions} /> : undefined
      }
    >
      <View style={[styles.content, actions.length === 0 ? styles.contentNoBar : null]}>
        {!classSessionId ? (
          <StateCard title="Không tìm thấy buổi tập" description="Thiếu mã buổi tập để tải chi tiết." />
        ) : sessionQuery.isLoading ? (
          <View style={styles.loadingState}>
            <ActivityIndicator size="large" color={Colors.light.primary} />
            <ThemedText type="bodySmall" style={styles.stateDescription}>
              Đang tải chi tiết buổi tập...
            </ThemedText>
          </View>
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
  );
}

const styles = StyleSheet.create({
  content: { gap: 16, paddingTop: 12, paddingHorizontal: 16, paddingBottom: 140 },
  contentNoBar: { paddingBottom: 32 },
  loadingState: { minHeight: 240, alignItems: "center", justifyContent: "center", gap: 12 },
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
