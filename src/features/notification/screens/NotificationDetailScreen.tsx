import { Bell } from "reicon-react-native";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter, type Href } from "expo-router";

import { HomeHeaderButton } from "@/routes/navigation/components/HomeHeaderButton";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { Colors } from "@/theme";

import { NotificationDetailInfoPanel } from "../components/NotificationDetailInfoPanel";
import { resolveNotificationHref } from "../navigation/notificationNavigationRegistry";
import {
  isNotificationMarkReadPending,
  isNotFoundError,
  isRevokedNotificationError,
  useMarkNotificationRead,
  useNotificationDetail,
} from "../queries/notificationQueries";
import {
  NotificationSkeletonList,
  NotificationStateView,
} from "../components/NotificationStateView";

const notificationListHref = "/notifications" as Href;

export default function NotificationDetailScreen() {
  const router = useRouter();
  const { notificationRecipientId } = useLocalSearchParams<{
    notificationRecipientId?: string;
  }>();
  const detailQuery = useNotificationDetail(notificationRecipientId);
  const { mutate: markRead, isPending: isMarkReadPending } =
    useMarkNotificationRead();
  const detail = detailQuery.data;

  useEffect(() => {
    if (!detail || detail.read || isMarkReadPending) return;
    if (isNotificationMarkReadPending(detail.notificationRecipientId)) return;
    markRead(detail.notificationRecipientId);
  }, [detail, isMarkReadPending, markRead]);

  // Pick fields explicitly: passing the recipient id would make an announcement
  // link to this very screen.
  const targetHref = detail
    ? resolveNotificationHref({
        referenceType: detail.referenceType,
        referenceId: detail.referenceId,
        payload: detail.payload,
      })
    : null;

  const backToList = () => {
    router.replace(notificationListHref);
  };

  const openTarget = targetHref
    ? () => {
        router.push(targetHref);
      }
    : undefined;

  return (
    <StackScreenLayout
      title="Chi tiết thông báo"
      rightActions={<HomeHeaderButton color={Colors.light.text} />}
      contentContainerStyle={[
        styles.screenContent,
        openTarget ? styles.screenContentWithBar : null,
      ]}
      floatingContent={
        openTarget ? (
          <FloatingActionBar
            actions={[
              {
                key: "open-target",
                label: "Mở màn hình liên quan",
                variant: "primary",
                onPress: openTarget,
              },
            ]}
          />
        ) : undefined
      }
    >
      <View style={styles.content}>
        {detailQuery.isLoading || detailQuery.isPending ? (
          <NotificationSkeletonList />
        ) : isRevokedNotificationError(detailQuery.error) ? (
          <NotificationStateView
            icon={<Bell />}
            title="Thông báo đã được thu hồi"
            description="Người gửi đã thu hồi thông báo này nên nội dung không còn khả dụng."
            actionLabel="Về hộp thư"
            onActionPress={backToList}
          />
        ) : detailQuery.isError || !detail ? (
          <NotificationStateView
            icon={<Bell />}
            title="Không tìm thấy thông báo"
            description="Thông báo có thể đã bị xóa hoặc bạn không còn quyền xem."
            actionLabel={isNotFoundError(detailQuery.error) ? "Về hộp thư" : "Thử lại"}
            onActionPress={
              isNotFoundError(detailQuery.error)
                ? backToList
                : () => void detailQuery.refetch()
            }
          />
        ) : (
          <NotificationDetailInfoPanel
            detail={detail}
            onBackToList={backToList}
            onOpenTarget={openTarget}
          />
        )}
      </View>
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    flexGrow: 1,
    backgroundColor: Colors.light.surface,
  },
  screenContentWithBar: {
    paddingBottom: 112,
  },
  content: {
    gap: 14,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 32,
  },
});
