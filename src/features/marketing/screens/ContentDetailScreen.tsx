import { Permission } from "@/features/authorization/domain/permissions";
import { useCan } from "@/features/authorization/hooks/useAccess";
import { useIsReadOnly } from "@/infrastructure/query/connectivity";
import { AdminButton } from "@/shared/ui/admin/AdministrationPrimitives";
import { useEffect, useState } from "react";
import { ActivityIndicator, AppState, Image, Linking, Pressable, StyleSheet, View } from "react-native";
import { MarketingDetailSkeleton } from "../components/MarketingSkeletons";
import { ArrowRightUp, ChevronRight, Trash6, User, VideoPlay } from "reicon-react-native";
import { formatSyncReason, remainingSyncSeconds } from "../domain/manualSync";
import { useRouter, type Href } from "expo-router";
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
  const canUpdateContent = useCan(Permission.MARKETING_CONTENT_UPDATE);
  const isReadOnly = useIsReadOnly();
  const [syncFeedback, setSyncFeedback] = useState<{ text: string; contentId: string; status?: string } | null>(null);
  const [imageAspectRatio, setImageAspectRatio] = useState<number | null>(null);
  const [editSheetOpen, setEditSheetOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const contents = useMarketingStore((s) => s.contents);
  const data = useMarketingContentDetail(contentId);
  const item = data.item ?? contents.find((c) => c.id === contentId);
  const isSyncing = sync.isPending || item?.syncStatus === "pending";
  const syncMessage = syncFeedback?.contentId === contentId && syncFeedback.status === item?.syncStatus
    ? syncFeedback.text : "";
  const setSyncMessage = (text: string) => setSyncFeedback(text
    ? { text, contentId, status: item?.syncStatus } : null);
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
        contentContainerStyle={styles.scrollContent}
      >
        {data.detail.isPending ? (
          <MarketingDetailSkeleton />
        ) : (
          <ThemedText type="bodySmall">
            {data.detail.isError
              ? "Không thể tải nội dung. Kéo xuống để thử lại."
              : "Không tìm thấy nội dung."}
          </ThemedText>
        )}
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
            ...(canUpdateContent
              ? [
                  {
                    key: "edit",
                    label: "Chỉnh sửa",
                    requiresNetwork: true,
                    disabled: isReadOnly,
                    variant: "outline" as const,
                    flex: 1,
                    onPress: () => setEditSheetOpen(true),
                  },
                ]
              : []),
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
            ...(canUpdateContent
              ? [
                  {
                    key: "delete",
                    label: "",
                    accessibilityLabel: "Xóa nội dung",
                    requiresNetwork: true,
                    disabled: isReadOnly,
                    variant: "ghost" as const,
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
                ]
              : []),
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

      <View style={styles.section}>
        <View style={styles.metricsHeader}>
          <ThemedText type="title">Chỉ số bài đăng</ThemedText>
          {!isSyncing && item.syncStatus === "synced" ? (
            <StatusBadge label="Đã đồng bộ" tone="success" />
          ) : null}
        </View>
        <ThemedText type="bodySmall" style={styles.muted}>
          Cập nhật gần nhất: {item.lastSyncedLabel}
        </ThemedText>
        <View style={styles.kpiGrid}>
          <KpiMetricCard label="Lượt xem" value={formatNumberVi(item.views)} />
          <KpiMetricCard label="Lượt thích" value={formatNumberVi(item.likes)} />
          <KpiMetricCard label="Bình luận" value={formatNumberVi(item.comments)} />
          <KpiMetricCard label="Chia sẻ" value={formatNumberVi(item.shares)} />
          {item.reach != null ? (
            <KpiMetricCard label="Tiếp cận" value={formatNumberVi(item.reach)} />
          ) : null}
        </View>
        {[item.views, item.likes, item.comments, item.shares].some(value => value == null) ? (
          <ThemedText type="bodySmall" style={styles.muted}>
            —: Nền tảng chưa cung cấp dữ liệu.
          </ThemedText>
        ) : null}
        {data.detail.isError ? (
          <ThemedText accessibilityRole="alert" style={styles.syncError}>
            Không tải được dữ liệu mới. Kéo xuống để thử lại.
          </ThemedText>
        ) : null}
        {isSyncing ? (
          <View style={styles.syncProgress} accessibilityLiveRegion="polite" accessibilityState={{ busy: true }}>
            <ActivityIndicator size="small" color={Colors.light.primary} />
            <View style={styles.syncCopy}>
              <ThemedText type="featureLabel">Đang đồng bộ chỉ số…</ThemedText>
              <ThemedText type="bodySmall" style={styles.muted}>
                Dữ liệu sẽ tự cập nhật khi hoàn tất.
              </ThemedText>
            </View>
          </View>
        ) : syncMessage ? (
          <ThemedText type="bodySmall" accessibilityRole="alert" style={styles.syncError}>
            {syncMessage}
          </ThemedText>
        ) : item.syncStatus === "failed" ? (
          <ThemedText type="bodySmall" accessibilityRole="alert" style={styles.syncError}>
            Đồng bộ thất bại: {formatSyncReason(data.detail.data?.dto.lastSyncError, "Chưa thể đồng bộ chỉ số.")}
          </ThemedText>
        ) : item.syncStatus === "unsupported" ? (
          <ThemedText type="bodySmall" style={styles.muted}>
            {formatSyncReason(data.detail.data?.dto.lastSyncError)}
          </ThemedText>
        ) : null}
        {allowed ? (
          <AdminButton requiresNetwork
            variant="secondary"
            label={isSyncing ? "Đang đồng bộ…" : remaining > 0
              ? `Đồng bộ sau ${waitLabel}` : item.syncStatus === "failed" ? "Thử đồng bộ lại" : "Đồng bộ chỉ số"}
            disabled={isSyncing || remaining > 0 || !data.detail.data}
            onPress={() => {
              setSyncMessage("");
              void sync.mutateAsync(item.id).then(result => {
                if (result.status === "UNAVAILABLE") setSyncMessage(formatSyncReason(result.reason));
              }).catch(() => setSyncMessage("Không thể yêu cầu đồng bộ. Vui lòng thử lại."));
            }}
          />
        ) : null}
      </View>
      {/* Tăng trưởng lượt xem */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Xem lịch sử tăng trưởng"
        onPress={() =>
          router.push(`/marketing/content/growth-history?id=${item.id}` as Href)
        }
        style={styles.section}
      >
        <View style={styles.growthHeaderRow}>
          <ThemedText type="title">Tăng trưởng lượt xem</ThemedText>
          <AppIcon
            icon={<ChevronRight />}
            size={18}
            color={Colors.light.textSecondary}
          />
        </View>
        <ContentGrowthLineChart data={history} />
        {data.history.isError && (
          <ThemedText type="bodySmall">
            Chưa tải được lịch sử chỉ số. Kéo xuống để thử lại.
          </ThemedText>
        )}
      </Pressable>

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

      <ConfirmationDialog requiresNetwork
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
    color: Colors.light.text,
  },
  muted: {
    color: Colors.light.textSecondary,
  },
  highBadge: {
    alignSelf: "flex-start",
    marginTop: 4,
  },
  metricsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
  },
  syncProgress: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },
  syncCopy: { flex: 1, gap: 4 },
  syncError: { color: Colors.light.error },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  section: {
    gap: 10,
  },
  growthHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
