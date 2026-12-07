import { useState } from "react";
import { useCan } from "@/features/authorization/hooks/useAccess";
import { Permission } from "@/features/authorization/domain/permissions";
import { AdminButton } from "@/shared/ui/admin/AdministrationPrimitives";
import { useSyncMarketingContent } from "../queries/socialAccountQueries";
import { Linking, Pressable, StyleSheet, View } from "react-native";
import { ArrowRightUp, User, VideoPlay } from "reicon-react-native";

import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AppIcon } from "@/shared/ui/AppIcon";
import { StatusBadge } from "@/shared/ui/StatusBadge";
import { ThemedText } from "@/shared/ui/ThemedText";
import {
  Colors,
  activeEffect,
  hexToRgba,
  radii,
} from "@/theme";
import { ContentGrowthLineChart } from "../components/MarketingCharts";
import { KpiMetricCard, formatNumberVi } from "../components/MarketingPrimitives";
import { useMarketingStore } from "../store/marketing.store";

export function ContentDetailScreen({ contentId }: { contentId: string }) {
  const sync=useSyncMarketingContent();
  const allowed=useCan(Permission.MARKETING_CONTENT_SYNC_UPDATE);
  const [syncMessage,setSyncMessage]=useState("");
  const contents = useMarketingStore((s) => s.contents);
  const item = contents.find((c) => c.id === contentId);

  if (!item) {
    return (
      <StackScreenLayout title="Chi tiết nội dung">
        <ThemedText type="bodySmall">Không tìm thấy nội dung.</ThemedText>
      </StackScreenLayout>
    );
  }

  return (
    <StackScreenLayout
      title="Chi tiết nội dung"
      contentContainerStyle={styles.scrollContent}
    >
      {/* Video preview placeholder */}
      <View style={styles.previewBox}>
        <View style={styles.playCircle}>
          <AppIcon icon={<VideoPlay />} size={26} color={Colors.light.surface} />
        </View>
        <ThemedText type="caption" style={styles.muted}>
          Ảnh đại diện video
        </ThemedText>
      </View>

      {/* Title & badge */}
      <View style={styles.titleBlock}>
        <ThemedText type="heading" style={styles.title}>
          {item.title}
        </ThemedText>
        <ThemedText type="bodySmall" style={styles.muted}>
          {item.platformLabel} · Đăng ngày {item.publishedDateLabel}
        </ThemedText>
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
        <KpiMetricCard label="Bình luận" value={formatNumberVi(item.comments)} />
        <KpiMetricCard label="Chia sẻ" value={formatNumberVi(item.shares)} />
      </View>

      {allowed&&<AdminButton label={sync.isPending?"Đang yêu cầu…":"Đồng bộ chỉ số"} disabled={sync.isPending} onPress={()=>{
        setSyncMessage("");void sync.mutateAsync(item.id).then(result=>setSyncMessage(result.status==="ACCEPTED"?"Đã đưa bài vào hàng đợi đồng bộ.":"Kênh hoặc token chưa sẵn sàng.")).catch(()=>setSyncMessage("Chưa thể đồng bộ. Kiểm tra token hoặc chờ hết thời gian giới hạn."));
      }}/>}
      {!!syncMessage&&<ThemedText accessibilityRole="alert">{syncMessage}</ThemedText>}
      {/* Tăng trưởng lượt xem */}
      <View style={styles.section}>
        <ThemedText type="title">Tăng trưởng lượt xem</ThemedText>
        <ContentGrowthLineChart data={item.growthSeries} />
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
            <AppIcon icon={<User />} size={18} color={Colors.light.textSecondary} />
            <View style={styles.memberCopy}>
              <ThemedText type="featureLabel">{item.ownerName}</ThemedText>
              <ThemedText type="caption" style={styles.muted}>
                Chịu trách nhiệm chính
              </ThemedText>
            </View>
          </View>
          {item.participantNames.map((name) => (
            <View key={name} style={styles.memberRow}>
              <AppIcon icon={<User />} size={18} color={Colors.light.textSecondary} />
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

        <Pressable
          accessibilityRole="button"
          onPress={() => {
            if (item.url) {
              void Linking.openURL(item.url);
            }
          }}
          style={({ pressed }) => [
            styles.externalLinkRow,
            activeEffect(pressed, "pressed"),
          ]}
        >
          <AppIcon icon={<ArrowRightUp />} size={18} color={Colors.light.text} />
          <ThemedText type="featureLabel">Xem bài đăng gốc</ThemedText>
        </Pressable>
      </View>
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: 16,
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 16,
  },
  previewBox: {
    height: 140,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    backgroundColor: hexToRgba(Colors.light.divider, 0.28),
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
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
