import { useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import {
  Award,
  Calendar,
  ChevronRight,
  Clock,
  Target,
  Users2,
  VideoPlay,
} from "reicon-react-native";
import { useRouter } from "expo-router";

import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AppIcon } from "@/shared/ui/AppIcon";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { InfoRow } from "@/shared/ui/commerce/CommercePrimitives";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { UserAvatar } from "@/shared/ui/UserAvatar";
import {
  Colors,
  activeEffect,
  hexToRgba,
  radii,
  typography,
} from "@/theme";
import type { AppIconElement } from "@/theme/icons";
import { StaffMonthlyBarChart } from "../components/MarketingCharts";
import {
  FilterPillButton,
  KpiMetricCard,
  MarketingProgressBar,
  formatNumberVi,
} from "../components/MarketingPrimitives";
import { useMarketingStore } from "../store/marketing.store";

export function StaffDetailScreen({ staffId }: { staffId: string }) {
  const router = useRouter();
  const staffList = useMarketingStore((s) => s.staff);
  const updateStaffTarget = useMarketingStore((s) => s.updateStaffTarget);

  const member = staffList.find((s) => s.id === staffId) ?? staffList[0];

  const [targetSheetOpen, setTargetSheetOpen] = useState(false);
  const [targetInput, setTargetInput] = useState(
    String(member?.monthlyTarget ?? 15),
  );

  if (!member) {
    return (
      <StackScreenLayout title="Hiệu suất nhân sự">
        <ThemedText type="bodySmall">Không tìm thấy nhân sự.</ThemedText>
      </StackScreenLayout>
    );
  }

  const progress =
    member.monthlyTarget > 0 ? member.paidCount / member.monthlyTarget : 0;
  const percent = Math.round(progress * 100);
  const metWeeklyKpi = member.weeklyKpiPercent >= 100;

  return (
    <StackScreenLayout
      title="Hiệu suất nhân sự"
      contentContainerStyle={styles.scrollContent}
    >
      {/* Header profile */}
      <View style={styles.profileRow}>
        <UserAvatar name={member.name} mode="initials" size={56} />
        <View style={styles.profileCopy}>
          <ThemedText type="heading" style={styles.name}>
            {member.name}
          </ThemedText>
          <ThemedText type="bodySmall" style={styles.muted}>
            {member.groupName}
          </ThemedText>
          <ThemedText
            type="caption"
            style={[
              styles.kpiStatus,
              { color: metWeeklyKpi ? Colors.light.success : Colors.light.warning },
            ]}
          >
            {metWeeklyKpi
              ? "Hoàn thành KPI nội dung tuần"
              : `Đạt ${member.weeklyKpiPercent}% KPI nội dung tuần`}
          </ThemedText>
        </View>
      </View>

      <FilterPillButton
        label="Tháng này"
        icon={<Calendar />}
        onPress={() => {}}
      />

      {/* Kết quả tuyển sinh */}
      <View style={styles.card}>
        <ThemedText type="bodySmall" style={styles.muted}>
          Kết quả tuyển sinh
        </ThemedText>
        <View style={styles.ratioRow}>
          <ThemedText type="heading" style={styles.bigRatio}>
            {member.paidCount}/{member.monthlyTarget}
          </ThemedText>
          <ThemedText type="title" style={styles.bold}>
            {percent}%
          </ThemedText>
        </View>
        <MarketingProgressBar
          progress={progress}
          color={Colors.light.header}
          height={8}
        />
        <ThemedText type="caption" style={styles.muted}>
          Đã đóng phí / Mục tiêu tháng
        </ThemedText>
      </View>

      {/* 2x2 Stats */}
      <View style={styles.kpiGrid}>
        <KpiMetricCard label="Ghi danh" value={`${member.enrolledCount}`} />
        <KpiMetricCard label="Đã tập thử" value={`${member.trialCount}`} />
        <KpiMetricCard
          label="Chuyển đổi"
          value={`${member.conversionRate.toFixed(1).replace(".", ",")}%`}
        />
        <KpiMetricCard
          label="Khách quá hạn"
          value={`${member.overdueLeadsCount}`}
        />
      </View>

      {/* Xu hướng tuyển sinh */}
      <View style={styles.section}>
        <ThemedText type="title">Xu hướng tuyển sinh</ThemedText>
        <StaffMonthlyBarChart data={member.monthlyTrend} />
      </View>

      <View style={styles.divider} />

      {/* Hiệu suất nội dung */}
      <View style={styles.section}>
        <ThemedText type="title">Hiệu suất nội dung</ThemedText>
        <InfoRow
          label="Chịu trách nhiệm chính"
          value={`${member.primaryContentCount} nội dung`}
        />
        <InfoRow
          label="Tham gia cùng đồng đội"
          value={`${member.participatedContentCount} nội dung`}
        />
        <InfoRow
          label="Tổng lượt xem nội dung chính"
          value={formatNumberVi(member.primaryContentViews)}
        />
        <InfoRow
          label="Video hiệu quả cao"
          value={`${member.highPerformingVideos}`}
        />
        <InfoRow
          label="KPI nội dung tuần"
          value={`${member.weeklyKpiPercent}%`}
        />
      </View>

      <View style={styles.divider} />

      {/* Hiệu quả link giới thiệu TBot */}
      <View style={styles.section}>
        <ThemedText type="title">Hiệu quả link giới thiệu TBot</ThemedText>
        <View style={styles.tbotBlock}>
          <View style={styles.tbotItem}>
            <ThemedText type="caption" style={styles.muted}>
              Khách truy cập mới
            </ThemedText>
            <ThemedText type="title" style={styles.bold}>
              {member.tbotNewVisitors}
            </ThemedText>
          </View>
          <View style={styles.tbotItem}>
            <ThemedText type="caption" style={styles.muted}>
              Khách bắt đầu chat
            </ThemedText>
            <ThemedText type="title" style={styles.bold}>
              {member.tbotStartedChats}
            </ThemedText>
          </View>
          <View style={styles.tbotItem}>
            <ThemedText type="caption" style={styles.muted}>
              Ghi danh qua link
            </ThemedText>
            <ThemedText type="title" style={styles.bold}>
              {member.tbotLinkEnrolled}
            </ThemedText>
          </View>
          <View style={styles.tbotItem}>
            <ThemedText type="caption" style={styles.muted}>
              Đã đóng phí qua link
            </ThemedText>
            <ThemedText type="title" style={styles.bold}>
              {member.tbotLinkPaid}
            </ThemedText>
          </View>
        </View>
      </View>

      <View style={styles.divider} />

      {/* Thành tích đủ điều kiện thưởng */}
      <View style={styles.section}>
        <ThemedText type="title">Thành tích đủ điều kiện thưởng</ThemedText>
        <ThemedText type="caption" style={styles.muted}>
          Học viên đã đóng phí được ghi nhận
        </ThemedText>
        <ThemedText type="heading" style={styles.bold}>
          {member.bonusEligibleCount}
        </ThemedText>
        <ThemedText type="caption" style={styles.muted}>
          Tiền thưởng do quản trị viên xác nhận theo chính sách trung tâm.
        </ThemedText>
      </View>

      <View style={styles.divider} />

      {/* Action links */}
      <View style={styles.actionLinks}>
        <ActionLinkRow
          icon={<Users2 />}
          label="Danh sách khách hàng"
          onPress={() => router.back()}
        />
        <ActionLinkRow
          icon={<VideoPlay />}
          label="Danh sách nội dung"
          onPress={() => router.back()}
        />
        <ActionLinkRow
          icon={<Clock />}
          label="Lịch sử KPI"
          onPress={() => setTargetSheetOpen(true)}
        />
        <ActionLinkRow
          icon={<Target />}
          label="Giao và điều chỉnh chỉ tiêu"
          onPress={() => {
            setTargetInput(String(member.monthlyTarget));
            setTargetSheetOpen(true);
          }}
        />
        <ActionLinkRow
          icon={<Award />}
          label="Xem thành tích tuyển sinh"
          onPress={() => router.back()}
        />
      </View>

      {/* Sheet: Giao và điều chỉnh chỉ tiêu */}
      <BottomSheetWindow
        visible={targetSheetOpen}
        title="Giao và điều chỉnh chỉ tiêu"
        onClose={() => setTargetSheetOpen(false)}
        footer={
          <FloatingActionBar
            placement="sheet"
            actions={[
              {
                label: "Lưu chỉ tiêu",
                variant: "primary",
                onPress: () => {
                  const parsed = parseInt(targetInput, 10);
                  if (!Number.isNaN(parsed) && parsed > 0) {
                    updateStaffTarget(member.id, parsed);
                  }
                  setTargetSheetOpen(false);
                },
              },
            ]}
          />
        }
      >
        <View style={styles.sheetForm}>
          <ThemedText type="bodySmall" style={styles.muted}>
            Chỉ tiêu học viên đóng phí tháng của {member.name}
          </ThemedText>
          <TextInput
            value={targetInput}
            onChangeText={setTargetInput}
            keyboardType="number-pad"
            style={styles.inputBox}
          />
        </View>
      </BottomSheetWindow>
    </StackScreenLayout>
  );
}

function ActionLinkRow({
  icon,
  label,
  onPress,
}: {
  icon: AppIconElement;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionLinkRow,
        activeEffect(pressed, "pressedHighlight"),
      ]}
    >
      <View style={styles.actionLinkLeft}>
        <AppIcon icon={icon} size={18} color={Colors.light.textSecondary} />
        <ThemedText type="bodySmall">{label}</ThemedText>
      </View>
      <AppIcon
        icon={<ChevronRight />}
        size={16}
        color={Colors.light.textSecondary}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: 16,
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 16,
  },
  profileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  profileCopy: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontWeight: "700",
    color: Colors.light.text,
  },
  muted: {
    color: Colors.light.textSecondary,
    fontSize: 13,
  },
  kpiStatus: {
    fontSize: 12,
    fontWeight: "600",
    marginTop: 2,
  },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.65),
    padding: 14,
    gap: 10,
  },
  ratioRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  bigRatio: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: "800",
    color: Colors.light.text,
  },
  bold: {
    fontWeight: "700",
    color: Colors.light.text,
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
  tbotBlock: {
    gap: 10,
  },
  tbotItem: {
    gap: 2,
  },
  actionLinks: {
    gap: 2,
  },
  actionLinkRow: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 4,
  },
  actionLinkLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  sheetForm: {
    gap: 12,
    paddingBottom: 16,
  },
  inputBox: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
    ...typography.bodySmall,
    color: Colors.light.text,
  },
});
