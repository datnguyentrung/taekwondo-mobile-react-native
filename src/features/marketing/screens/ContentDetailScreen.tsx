import { Permission } from "@/features/authorization/domain/permissions";
import { useCan } from "@/features/authorization/hooks/useAccess";
import { AdminButton } from "@/shared/ui/admin/AdministrationPrimitives";
import { useEffect, useState } from "react";
import { AppState, Image, Linking, StyleSheet, View } from "react-native";
import { ArrowRightUp, Trash6, User, VideoPlay } from "reicon-react-native";
import { formatSyncReason, remainingSyncSeconds } from "../domain/manualSync";
import { useRouter } from "expo-router";
import {
  useDeleteMarketingContent,
  useMarketingContentDetail,
  useSyncMarketingContent,
  useUpdateMarketingContent,
} from "../queries/contentDetailQueries";

import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AppIcon } from "@/shared/ui/AppIcon";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { StatusBadge } from "@/shared/ui/StatusBadge";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import { Colors, hexToRgba, radii } from "@/theme";
import { EditContentSheet } from "../components/EditContentSheet";
import { ContentGrowthLineChart } from "../components/MarketingCharts";
import {
  KpiMetricCard,
  formatNumberVi,
} from "../components/MarketingPrimitives";
import { toApiContentType } from "../domain/contentType";
import { useMarketingStore } from "../store/marketing.store";

export function ContentDetailScreen({ contentId }: { contentId: string }) {
  const router = useRouter();
  const toast = useToast();
  const sync = useSyncMarketingContent();
  const updateMutation = useUpdateMarketingContent();
  const deleteMutation = useDeleteMarketingContent();
  const allowed = useCan(Permission.MARKETING_CONTENT_SYNC_UPDATE);
  const [syncMessage, setSyncMessage] = useState("");
  const [imageAspectRatio, setImageAspectRatio] = useState<number | null>(null);
  const [editSheetOpen, setEditSheetOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const contents = useMarketingStore((s) => s.contents);
  const data = useMarketingContentDetail(contentId);
  const item = data.item ?? contents.find((c) => c.id === contentId);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") setNow(Date.now());
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);
  const remaining = remainingSyncSeconds(data.deadline, now);
  const waitLabel = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`;
  const refreshing = data.detail.isRefetching || data.history.isRefetching;
  const refresh = async () => {
    await data.refresh();
  };
  const history =
    data.history.data?.content
      .slice()
      .reverse()
      .map((row) => ({
        date: row.capturedAt.slice(0, 10),
        views: row.viewCount,
      })) ??
    item?.growthSeries ??
    [];

  if (!item) {
    return (
      <StackScreenLayout
        title="Chi tiết nội dung"
        onRefresh={refresh}
        refreshing={refreshing}
      >
        <ThemedText type="bodySmall">
          {data.detail.isPending
            ? "Đang tải nội dung…"
            : data.detail.isError
              ? "Không thể tải nội dung. Kéo xuống để thử lại."
              : "Không tìm thấy nội dung."}
        </ThemedText>
      </StackScreenLayout>
    );
  }

  return (
    <StackScreenLayout
      title="Chi tiết nội dung"
      onRefresh={refresh}
      refreshing={refreshing}
      contentContainerStyle={styles.scrollContent}
      floatingContent={
        <FloatingActionBar
          actions={[
            {
              key: "edit",
              label: "Chỉnh sửa",
              variant: "outline",
              flex: 1,
              onPress: () => setEditSheetOpen(true),
            },
            {
              key: "open-original",
              label: "Xem bài đăng gốc",
              variant: "primary",
              flex: 1.3,
              disabled: !item.url,
              icon: (
                <AppIcon
                  icon={<ArrowRightUp />}
                  size={18}
                  color={Colors.light.surface}
                />
              ),
              iconPosition: "right",
              onPress: () => {
                if (item.url) {
                  void Linking.openURL(item.url);
                }
              },
            },
            {
              key: "delete",
              label: "",
              accessibilityLabel: "Xóa nội dung",
              variant: "ghost",
              flex: 0,
              icon: (
                <AppIcon
                  icon={<Trash6 />}
                  size={30}
                  color={Colors.light.error}
                />
              ),
              style: {
                width: 44,
                minWidth: 44,
                paddingHorizontal: 0,
                backgroundColor: "transparent",
                borderWidth: 0,
              },
              onPress: () => setDeleteDialogOpen(true),
            },
          ]}
        />
      }
    >
      {/* Video/post preview */}
      <View
        style={[
          styles.previewBox,
          !item.thumbnailUrl && styles.previewPlaceholderBox,
        ]}
      >
        {item.thumbnailUrl ? (
          <Image
            source={{ uri: item.thumbnailUrl }}
            style={[
              styles.previewImage,
              { aspectRatio: imageAspectRatio ?? 16 / 9 },
            ]}
            resizeMode="contain"
            onLoad={(event) => {
              const { width, height } = event.nativeEvent.source ?? {};
              if (width > 0 && height > 0) {
                setImageAspectRatio(width / height);
              }
            }}
          />
        ) : (
          <>
            <View style={styles.playCircle}>
              <AppIcon
                icon={<VideoPlay />}
                size={26}
                color={Colors.light.surface}
              />
            </View>
            <ThemedText type="caption" style={styles.muted}>
              {item.contentType === "video" ||
              item.contentType === "reel_shorts"
                ? "Ảnh đại diện video"
                : "Ảnh đại diện bài viết"}
            </ThemedText>
          </>
        )}
      </View>

      {/* Title & badge */}
      <View style={styles.titleBlock}>
        <ThemedText type="heading" style={styles.title}>
          {item.title}
        </ThemedText>
        <ThemedText type="bodySmall" style={styles.muted}>
          {item.platformLabel} · Đăng ngày {item.publishedDateLabel}
        </ThemedText>
        {item.note ? (
          <ThemedText type="bodySmall" style={styles.muted}>
            Ghi chú: {item.note}
          </ThemedText>
        ) : null}
        {item.isHighPerforming ? (
          <StatusBadge
            label="Hiệu quả cao"
            tone="primary"
            style={styles.highBadge}
          />
        ) : null}
      </View>

      {/* 2x2 Stats */}
      <View style={styles.kpiGrid}>
        <KpiMetricCard label="Lượt xem" value={formatNumberVi(item.views)} />
        <KpiMetricCard label="Lượt thích" value={formatNumberVi(item.likes)} />
        <KpiMetricCard
          label="Bình luận"
          value={formatNumberVi(item.comments)}
        />
        <KpiMetricCard label="Chia sẻ" value={formatNumberVi(item.shares)} />
        {item.reach != null ? (
          <KpiMetricCard label="Tiếp cận" value={formatNumberVi(item.reach)} />
        ) : null}
      </View>

      {data.detail.isError && (
        <ThemedText accessibilityRole="alert">
          Không tải được dữ liệu mới. Kéo xuống để thử lại.
        </ThemedText>
      )}
      {allowed && (
        <AdminButton
          label={
            sync.isPending
              ? "Đang yêu cầu…"
              : remaining > 0
                ? `Đồng bộ sau ${waitLabel}`
                : "Đồng bộ chỉ số"
          }
          disabled={sync.isPending || remaining > 0 || !data.detail.data}
          onPress={() => {
            setSyncMessage("");
            void sync
              .mutateAsync(item.id)
              .then((result) =>
                setSyncMessage(
                  result.status === "ACCEPTED"
                    ? "Đã đưa bài vào hàng đợi. Chỉ số sẽ cập nhật khi đồng bộ hoàn tất."
                    : result.status === "COOLDOWN"
                      ? "Bài đang trong thời gian chờ đồng bộ."
                      : formatSyncReason(result.reason),
                ),
              )
              .catch(() =>
                setSyncMessage("Không thể yêu cầu đồng bộ. Vui lòng thử lại."),
              );
          }}
        />
      )}
      {remaining > 0 && (
        <ThemedText type="bodySmall">
          Có thể đồng bộ tiếp sau {waitLabel}.
        </ThemedText>
      )}
      {!!syncMessage && (
        <ThemedText accessibilityRole="alert">{syncMessage}</ThemedText>
      )}
      <ThemedText type="bodySmall" style={styles.muted}>
        {item.syncStatus === "pending"
          ? "Đang chờ đồng bộ chỉ số. Kéo xuống để kiểm tra dữ liệu mới."
          : item.syncStatus === "failed"
            ? `Đồng bộ thất bại: ${formatSyncReason(data.detail.data?.dto.lastSyncError, "Chưa thể đồng bộ chỉ số.")}`
            : item.syncStatus === "unsupported"
              ? formatSyncReason(data.detail.data?.dto.lastSyncError)
              : "Chỉ số không được nền tảng cung cấp sẽ hiển thị —; số 0 là giá trị đã ghi nhận."}
      </ThemedText>
      {/* Tăng trưởng lượt xem */}
      <View style={styles.section}>
        <ThemedText type="title">Tăng trưởng lượt xem</ThemedText>
        <ContentGrowthLineChart data={history} />
        {data.history.isError && (
          <ThemedText type="bodySmall">
            Chưa tải được lịch sử chỉ số. Kéo xuống để thử lại.
          </ThemedText>
        )}
        <ThemedText type="caption" style={styles.muted}>
          Đồng bộ lần cuối: {item.lastSyncedLabel}
        </ThemedText>
      </View>

      <View style={styles.divider} />

      {/* Đội ngũ thực hiện */}
      <View style={styles.section}>
        <ThemedText type="title">Đội ngũ thực hiện</ThemedText>
        <View style={styles.teamList}>
          <View style={styles.memberRow}>
            <AppIcon
              icon={<User />}
              size={18}
              color={Colors.light.textSecondary}
            />
            <View style={styles.memberCopy}>
              <ThemedText type="featureLabel">{item.ownerName}</ThemedText>
              <ThemedText type="caption" style={styles.muted}>
                Chịu trách nhiệm chính
              </ThemedText>
            </View>
          </View>
          {item.participantNames.map((name) => (
            <View key={name} style={styles.memberRow}>
              <AppIcon
                icon={<User />}
                size={18}
                color={Colors.light.textSecondary}
              />
              <View style={styles.memberCopy}>
                <ThemedText type="featureLabel">{name}</ThemedText>
                <ThemedText type="caption" style={styles.muted}>
                  Tham gia
                </ThemedText>
              </View>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.divider} />

      {/* Hiệu quả tuyển sinh */}
      <View style={styles.section}>
        <ThemedText type="title">Hiệu quả tuyển sinh</ThemedText>
        <ThemedText type="bodySmall" style={styles.muted}>
          {item.tbotVisits !== undefined
            ? `Ghi nhận ${item.tbotVisits} lượt truy cập TBot · ${item.tbotLeads ?? 0} ghi danh · ${item.tbotPaid ?? 0} đã đóng phí quy được cho nội dung này.`
            : "Chỉ hiển thị số lượt truy cập TBot, ghi danh và đăng ký quy được cho nội dung nếu có dữ liệu theo dõi riêng."}
        </ThemedText>
      </View>

      <EditContentSheet
        visible={editSheetOpen}
        onClose={() => setEditSheetOpen(false)}
        initialValues={{
          title: item.title,
          type: item.contentType,
          url: item.url ?? "",
        }}
        accountId={
          data.detail.data?.dto?.marketingSocialAccountId
            ? String(data.detail.data.dto.marketingSocialAccountId)
            : undefined
        }
        externalPostId={
          data.detail.data?.dto?.externalPostId
            ? String(data.detail.data.dto.externalPostId)
            : undefined
        }
        submitting={updateMutation.isPending}
        onSubmit={async (values) => {
          try {
            await updateMutation.mutateAsync({
              id: contentId,
              payload: {
                title: values.title,
                contentType: toApiContentType(values.type),
                canonicalUrl: values.url,
                externalPostId: values.externalPostId,
              },
            });
            setEditSheetOpen(false);
            toast.show({
              variant: "success",
              message: "Đã lưu thay đổi nội dung.",
            });
          } catch {
            toast.show({
              variant: "error",
              message: "Không thể lưu thay đổi. Vui lòng thử lại.",
            });
          }
        }}
      />

      <ConfirmationDialog
        visible={deleteDialogOpen}
        title="Xóa nội dung?"
        description="Nội dung sẽ được ẩn khỏi danh sách đã đăng nhưng vẫn giữ lại lịch sử số liệu."
        confirmLabel="Xóa"
        pending={deleteMutation.isPending}
        onCancel={() => setDeleteDialogOpen(false)}
        onConfirm={async () => {
          try {
            await deleteMutation.mutateAsync(contentId);
            setDeleteDialogOpen(false);
            toast.show({ variant: "success", message: "Đã xóa nội dung." });
            router.back();
          } catch {
            toast.show({
              variant: "error",
              message: "Không thể xóa nội dung. Vui lòng thử lại.",
            });
          }
        }}
      />
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: 16,
    paddingHorizontal: 20,
    paddingBottom: 140,
    gap: 16,
  },
  previewBox: {
    width: "100%",
    borderRadius: radii.lg,
    borderCurve: "continuous",
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  previewPlaceholderBox: {
    height: 180,
    backgroundColor: hexToRgba(Colors.light.divider, 0.28),
  },
  previewImage: {
    width: "100%",
    maxHeight: 480,
  },
  playCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: hexToRgba(Colors.light.text, 0.65),
    alignItems: "center",
    justifyContent: "center",
  },
  titleBlock: {
    gap: 4,
  },
  title: {
    fontWeight: "700",
    color: Colors.light.text,
  },
  muted: {
    color: Colors.light.textSecondary,
    fontSize: 13,
  },
  highBadge: {
    alignSelf: "flex-start",
    marginTop: 4,
  },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  section: {
    gap: 10,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
  },
  teamList: {
    gap: 12,
  },
  memberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  memberCopy: {
    flex: 1,
    gap: 1,
  },
  externalLinkRow: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 6,
  },
});
