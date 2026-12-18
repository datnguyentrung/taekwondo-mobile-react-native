import { useRouter, type Href } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Bullhorn, Trash6, Users } from "reicon-react-native";

import { getApiErrorMessage } from "@/infrastructure/http/httpError";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { AppIcon } from "@/shared/ui/AppIcon";
import { NavigationMenu, NavigationMenuItem } from "@/shared/ui/NavigationMenu";
import { StatusBadge } from "@/shared/ui/StatusBadge";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import {
  AdminCard,
  AdminChip,
  AdminInfoBanner,
  adminStyles,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors, radii } from "@/theme";
import { classifyAnnouncementError } from "../domain/announcementErrors";

import { AnnouncementDetailSkeleton } from "../components/AnnouncementSkeletons";
import { PushDeliveryTiles } from "../components/PushDeliveryTiles";
import { ReadDonut } from "../components/ReadDonut";
import { RevokeAnnouncementSheet } from "../components/RevokeAnnouncementSheet";
import {
  PUBLISH_STATUS_LABELS,
  formatAudiences,
  formatServerDateTime,
  formatTargetViews,
  isPublishInProgress,
} from "../domain/announcementFormat";
import { getDetailActionState } from "../domain/announcementLifecycle";
import { useScreenActive } from "../hooks/useScreenActive";
import { announcementRecipientsHref } from "../navigation/openAnnouncementComposer";
import {
  useAnnouncementCapabilities,
  useAnnouncementDetail,
  useRemindUnreadAnnouncement,
  useRetryAnnouncementPush,
  useRevokeAnnouncement,
} from "../queries/announcementQueries";

type AnnouncementDetailScreenProps = {
  announcementId?: string;
};

function badgeTone(
  status: string,
): "success" | "warning" | "primary" | "neutral" {
  if (status === "COMPLETED") return "success";
  if (status === "PARTIALLY_FAILED") return "warning";
  if (status === "FAILED") return "primary";
  return "neutral";
}

export default function AnnouncementDetailScreen({
  announcementId,
}: AnnouncementDetailScreenProps) {
  const router = useRouter();
  const toast = useToast();
  const screenActive = useScreenActive();
  const detailQuery = useAnnouncementDetail(announcementId, {
    pollingEnabled: screenActive,
  });
  const capabilities = useAnnouncementCapabilities(undefined, true);
  const retry = useRetryAnnouncementPush(announcementId);
  const remind = useRemindUnreadAnnouncement(announcementId);
  const revoke = useRevokeAnnouncement(announcementId);
  const [confirmRetry, setConfirmRetry] = useState(false);
  const [confirmRemind, setConfirmRemind] = useState(false);
  const [revokeOpen, setRevokeOpen] = useState(false);

  const detail = detailQuery.data;
  const stats = detail?.statistics;
  const actions = detail?.actions;
  const failedCount = stats?.push.failed ?? 0;
  const retryableCount = actions?.retryableFailedCount ?? failedCount;
  const actionState = getDetailActionState(
    detail,
    Boolean(capabilities.data?.canRetry) && failedCount > 0,
  );
  const { revoked, canRetry, canRemind, canRevoke } = actionState;
  const lifecycle = detail?.lifecycle;
  const hasBar = canRetry || canRemind || canRevoke;

  const handleServerError = (error: unknown, fallback: string) => {
    const classified = classifyAnnouncementError(error, fallback);
    toast.show({ message: classified.message, variant: "error" });
    // Cooldown, limit, "nothing to send", revoked...: the server state moved on.
    if (
      classified.action === "REFETCH_DETAIL" ||
      classified.action === "REVOKED"
    ) {
      void detailQuery.refetch();
    }
  };

  const handleRemind = () => {
    setConfirmRemind(false);
    remind.mutate(undefined, {
      onSuccess: (response) =>
        toast.show({
          message: `Đã xếp hàng nhắc ${response.targetedAccountCount} tài khoản chưa đọc.`,
          variant: "success",
        }),
      onError: (error) =>
        handleServerError(error, "Không thể nhắc người chưa đọc."),
    });
  };

  const handleRevoke = (reason: string) => {
    revoke.mutate(reason, {
      onSuccess: (response) => {
        setRevokeOpen(false);
        toast.show({
          message: response.alreadyRevoked
            ? "Thông báo đã được thu hồi trước đó."
            : "Đã thu hồi thông báo.",
          variant: "success",
        });
      },
      onError: (error) => {
        setRevokeOpen(false);
        handleServerError(error, "Không thể thu hồi thông báo.");
      },
    });
  };

  const handleRetry = () => {
    setConfirmRetry(false);
    retry.mutate(undefined, {
      onSuccess: (response) =>
        toast.show({
          message: `Đã xếp lại ${response.retryQueuedCount} lượt gửi push.`,
          variant: "success",
        }),
      onError: (error) => {
        toast.show({
          message: getApiErrorMessage(error, "Không thể gửi lại push."),
          variant: "error",
        });
        void detailQuery.refetch();
      },
    });
  };

  return (
    <StackScreenLayout
      title="Chi tiết thông báo"
      refreshing={detailQuery.isRefetching}
      onRefresh={() => void detailQuery.refetch()}
      contentContainerStyle={hasBar ? styles.contentWithBar : styles.content}
      floatingContent={
        hasBar ? (
          <FloatingActionBar
            actions={[
              ...(canRemind
                ? [
                    {
                      key: "remind",
                      label: "Nhắc lại",
                      variant: "outline" as const,
                      flex: 1,
                      loading: remind.isPending,
                      disabled:
                        remind.isPending ||
                        Boolean(actionState.coolingDownUntil),
                      onPress: () => setConfirmRemind(true),
                      testID: "announcement-remind-button",
                    },
                  ]
                : []),
              ...(canRetry
                ? [
                    {
                      key: "retry",
                      label: "Gửi lại push",
                      variant: "primary" as const,
                      flex: 1.2,
                      loading: retry.isPending,
                      disabled: retry.isPending,
                      onPress: () => setConfirmRetry(true),
                      testID: "announcement-retry-button",
                    },
                  ]
                : []),
              ...(canRevoke
                ? [
                    {
                      key: "revoke",
                      label: "",
                      accessibilityLabel: "Thu hồi thông báo",
                      variant: "ghost" as const,
                      flex: 0,
                      style: styles.revokeIconButton,
                      icon: (
                        <AppIcon
                          icon={<Trash6 />}
                          size={28}
                          color={Colors.light.error}
                        />
                      ),
                      disabled: revoke.isPending,
                      onPress: () => setRevokeOpen(true),
                      testID: "announcement-revoke-button",
                    },
                  ]
                : []),
            ]}
          />
        ) : undefined
      }
    >
      {!announcementId ? (
        <AdminInfoBanner tone="warning">Thiếu mã thông báo.</AdminInfoBanner>
      ) : detailQuery.isLoading ? (
        <AnnouncementDetailSkeleton />
      ) : detailQuery.isError || !detail || !stats ? (
        <AdminCard style={styles.card}>
          <ThemedText type="body">
            Không tải được chi tiết thông báo.
          </ThemedText>
          <ThemedText type="bodySmall" themeColor="textSecondary">
            Thông báo không tồn tại hoặc bạn không có quyền xem.
          </ThemedText>
          <ThemedText
            type="linkPrimary"
            accessibilityRole="button"
            onPress={() => void detailQuery.refetch()}
          >
            Thử lại
          </ThemedText>
        </AdminCard>
      ) : (
        <>
          <AdminCard style={styles.card}>
            <View style={adminStyles.chips}>
              <StatusBadge
                label={PUBLISH_STATUS_LABELS[detail.status] ?? detail.status}
                tone={badgeTone(detail.status)}
              />
              {revoked ? (
                <StatusBadge label="Đã thu hồi" tone="primary" />
              ) : null}
              {detail.urgent ? <AdminChip label="Khẩn" tone="danger" /> : null}
            </View>
            {revoked ? (
              <AdminInfoBanner tone="warning">
                Đã thu hồi lúc {formatServerDateTime(lifecycle?.revokedAt)}
                {lifecycle?.revokedByName
                  ? ` bởi ${lifecycle.revokedByName}`
                  : ""}
                {lifecycle?.revokeReason
                  ? `. Lý do: ${lifecycle.revokeReason}`
                  : "."}{" "}
                Push đã gửi trước đó không thể thu hồi.
              </AdminInfoBanner>
            ) : null}
            <ThemedText type="title">{detail.title}</ThemedText>
            <ThemedText type="body">{detail.body}</ThemedText>
            <ThemedText type="bodySmall" themeColor="textSecondary">
              Gửi tới: {formatTargetViews(detail.targets)}
            </ThemedText>
            <ThemedText type="bodySmall" themeColor="textSecondary">
              Nhóm nhận: {formatAudiences(detail.audiences)}
            </ThemedText>
            <ThemedText type="bodySmall" themeColor="textSecondary">
              {detail.sender?.displayName
                ? `Người gửi: ${detail.sender.displayName} · `
                : ""}
              {formatServerDateTime(detail.publishedAt)}
            </ThemedText>
            {isPublishInProgress(detail.status) && !revoked ? (
              <AdminInfoBanner>
                Đang gửi push, số liệu sẽ tự cập nhật.
              </AdminInfoBanner>
            ) : null}
          </AdminCard>

          <AdminCard style={styles.card}>
            <ThemedText type="featureLabel">Tình trạng đọc inbox</ThemedText>
            <View style={styles.donutRow}>
              <ReadDonut
                read={stats.readRecipientCount}
                unread={stats.unreadRecipientCount}
              />
              <View style={styles.legend}>
                <LegendRow
                  color={Colors.light.primary}
                  label="Đã đọc"
                  value={stats.readRecipientCount}
                />
                <LegendRow
                  color={Colors.light.backgroundSelected}
                  label="Chưa đọc"
                  value={stats.unreadRecipientCount}
                />
                <LegendRow
                  color={Colors.light.text}
                  label="Tổng dòng inbox"
                  value={stats.recipientCount}
                />
              </View>
            </View>
            <ThemedText type="caption" themeColor="textSecondary">
              Tính theo dòng thông báo trong app (người nhận + học viên liên
              quan). {stats.uniqueAccountCount} tài khoản duy nhất.
            </ThemedText>
          </AdminCard>

          <AdminCard style={styles.card}>
            <ThemedText type="featureLabel">Kết quả gửi push</ThemedText>
            <PushDeliveryTiles stats={stats.push} />
            {canRetry ? (
              <ThemedText type="bodySmall" themeColor="textSecondary">
                {retryableCount} lượt thất bại có thể gửi lại.
              </ThemedText>
            ) : null}
          </AdminCard>

          {canRemind && actions ? (
            <AdminCard style={styles.card}>
              <ThemedText type="featureLabel">Nhắc người chưa đọc</ThemedText>
              <ThemedText
                type="bodySmall"
                themeColor="textSecondary"
                testID="announcement-remind-hint"
              >
                Đã nhắc {actions.remindCount}/{actions.remindMax} lần
                {actionState.remindsLeft !== null
                  ? ` · còn ${actionState.remindsLeft} lần`
                  : ""}
                {actionState.coolingDownUntil
                  ? `. Có thể nhắc lại sau ${formatServerDateTime(actionState.coolingDownUntil)}`
                  : "."}
              </ThemedText>
            </AdminCard>
          ) : null}

          <NavigationMenu>
            <NavigationMenuItem
              icon={<Users />}
              iconBox
              title="Danh sách người nhận"
              onPress={() =>
                router.push(announcementRecipientsHref(detail.announcementId))
              }
            />
            <NavigationMenuItem
              icon={<Bullhorn />}
              iconBox
              title="Xem người chưa đọc"
              count={stats.unreadRecipientCount}
              onPress={() =>
                router.push(
                  `${announcementRecipientsHref(detail.announcementId) as string}?read=false` as unknown as Href,
                )
              }
            />
          </NavigationMenu>
        </>
      )}

      <ConfirmationDialog
        visible={confirmRemind}
        title="Nhắc người chưa đọc"
        description={`Hệ thống sẽ gửi lại push cho các tài khoản chưa đọc thông báo này (${stats?.unreadRecipientCount ?? 0} dòng chưa đọc). Không tạo thêm thông báo trong hộp thư. Mỗi thông báo nhắc tối đa ${actions?.remindMax ?? 0} lần.`}
        confirmLabel="Nhắc ngay"
        pending={remind.isPending}
        onCancel={() => setConfirmRemind(false)}
        onConfirm={handleRemind}
      />
      <RevokeAnnouncementSheet
        visible={revokeOpen}
        pending={revoke.isPending}
        onClose={() => setRevokeOpen(false)}
        onConfirm={handleRevoke}
      />
      <ConfirmationDialog
        visible={confirmRetry}
        title="Gửi lại push thất bại"
        description={`Hệ thống sẽ thử gửi lại push cho ${retryableCount} lượt thất bại. Thông báo trong app không bị ảnh hưởng.`}
        confirmLabel="Gửi lại"
        pending={retry.isPending}
        onCancel={() => setConfirmRetry(false)}
        onConfirm={handleRetry}
      />
    </StackScreenLayout>
  );
}

function LegendRow({
  color,
  label,
  value,
}: {
  color: string;
  label: string;
  value: number;
}) {
  return (
    <View style={styles.legendRow}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <ThemedText type="bodySmall" style={styles.legendLabel}>
        {label}
      </ThemedText>
      <ThemedText type="featureLabel">
        {value.toLocaleString("vi-VN")}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 16,
  },
  contentWithBar: {
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 140,
    gap: 16,
  },
  card: { gap: 10 },
  donutRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  legend: { flex: 1, gap: 10 },
  legendRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  legendLabel: { flex: 1 },
  dot: { width: 10, height: 10, borderRadius: radii.pill },
  revokeIconButton: {
    width: 44,
    minWidth: 44,
    paddingHorizontal: 0,
    backgroundColor: "transparent",
    borderWidth: 0,
  },
});
