import { useRouter, type Href } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Switch, TextInput, View } from "react-native";
import {
  Award,
  Bell,
  ChevronRight,
  Clock,
  Link,
  ShieldUser,
  Target,
  TrendUp,
  Users2,
  Video,
} from "reicon-react-native";

import { Permission, useCan } from "@/features/authorization";
import { useIsReadOnly } from "@/infrastructure/query/connectivity";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AppIcon } from "@/shared/ui/AppIcon";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import { Colors, activeEffect, hexToRgba, radii, typography } from "@/theme";
import type { AppIconElement } from "@/theme/icons";
import {
  useTenantMarketingTargets,
  useUpsertTenantTarget,
} from "../queries/marketingTargetQueries";
import { useMarketingStore } from "../store/marketing.store";
import { SettingRowSubtitleSkeleton } from "../components/MarketingSkeletons";

type ActiveSettingModal = "paid_goal" | "content_goal" | "alerts" | "info" | null;

export function MarketingSettingsScreen() {
  const router = useRouter();
  const toast = useToast();
  const isReadOnly = useIsReadOnly();
  const canCreateTarget = useCan(Permission.MARKETING_TARGET_CREATE);
  const canUpdateTarget = useCan(Permission.MARKETING_TARGET_UPDATE);
  const alertRules = useMarketingStore((s) => s.alertRules);
  const toggleAlertRule = useMarketingStore((s) => s.toggleAlertRule);

  const targetsQuery = useTenantMarketingTargets();
  const upsertTarget = useUpsertTenantTarget();

  const canEditPaidGoal = targetsQuery.monthlyPaidTarget ? canUpdateTarget : canCreateTarget;
  const canEditContentGoal = targetsQuery.weeklyContentTarget ? canUpdateTarget : canCreateTarget;

  const [activeModal, setActiveModal] = useState<ActiveSettingModal>(null);
  const [infoTitle, setInfoTitle] = useState("");
  const [infoDesc, setInfoDesc] = useState("");
  const [paidGoalInput, setPaidGoalInput] = useState("");
  const [contentGoalInput, setContentGoalInput] = useState("");

  const openInfoSheet = (title: string, desc: string) => {
    setInfoTitle(title);
    setInfoDesc(desc);
    setActiveModal("info");
  };

  return (
    <StackScreenLayout
      title="Cài đặt Marketing"
      contentContainerStyle={styles.scrollContent}
    >
      {/* Quản lý mục tiêu */}
      <View style={styles.section}>
        <ThemedText type="caption" style={styles.sectionLabel}>
          Quản lý mục tiêu
        </ThemedText>
        <View style={styles.groupCard}>
          <SettingRow
            icon={<Target />}
            title="Chỉ tiêu tuyển sinh"
            loading={targetsQuery.isLoading}
            subtitle={
              targetsQuery.monthlyPaidTarget
                ? `Mục tiêu tháng: ${targetsQuery.monthlyPaidTarget.targetValue} học viên`
                : "Theo tháng, quý, nhóm và nhân sự"
            }
            onPress={() => {
              const current = targetsQuery.monthlyPaidTarget?.targetValue;
              setPaidGoalInput(current != null ? String(current) : "");
              setActiveModal("paid_goal");
            }}
          />
          <SettingRow
            icon={<Video />}
            title="KPI sản xuất nội dung"
            loading={targetsQuery.isLoading}
            subtitle={
              targetsQuery.weeklyContentTarget
                ? `Mục tiêu tuần: ${targetsQuery.weeklyContentTarget.targetValue} nội dung`
                : "Số lượng nội dung theo tuần"
            }
            onPress={() => {
              const current = targetsQuery.weeklyContentTarget?.targetValue;
              setContentGoalInput(current != null ? String(current) : "");
              setActiveModal("content_goal");
            }}
          />
          <SettingRow
            icon={<Users2 />}
            title="Quản lý nhóm Marketing"
            subtitle="Thành viên và trưởng nhóm"
            isLast
            onPress={() => router.push("/marketing/groups" as Href)}
          />
        </View>
      </View>

      {/* Quản lý nghiệp vụ */}
      <View style={styles.section}>
        <ThemedText type="caption" style={styles.sectionLabel}>
          Quản lý nghiệp vụ
        </ThemedText>
        <View style={styles.groupCard}>
          <SettingRow
            icon={<Users2 />}
            title="Quy tắc ghi nhận tuyển sinh"
            subtitle="Người giới thiệu, người phụ trách"
            onPress={() =>
              openInfoSheet(
                "Quy tắc ghi nhận tuyển sinh",
                "Ghi nhận riêng người giới thiệu và người phụ trách tư vấn. Tổng số học viên mới của trung tâm chỉ được tính +1 cho mỗi học viên đóng phí.",
              )
            }
          />
          <SettingRow
            icon={<Award />}
            title="Chính sách thưởng"
            subtitle="Điều kiện và xác nhận thưởng"
            onPress={() =>
              openInfoSheet(
                "Chính sách thưởng",
                "Học viên mới đã đăng ký và đóng phí đủ điều kiện được ghi nhận cho nhân sự phụ trách. Tiền thưởng do quản trị viên xác nhận cuối kỳ.",
              )
            }
          />
          <SettingRow
            icon={<Bell />}
            title="Cấu hình cảnh báo"
            subtitle="Chăm sóc khách hàng và hiệu suất"
            onPress={() => setActiveModal("alerts")}
          />
          <SettingRow
            icon={<TrendUp />}
            title="Tiêu chí nội dung hiệu quả"
            subtitle="Ngưỡng tương tác và video viral"
            isLast
            onPress={() =>
              openInfoSheet(
                "Tiêu chí nội dung hiệu quả",
                "Video đạt từ 3 lần lượt xem trung vị của các video cùng nền tảng trong cùng khoảng thời gian sẽ được đánh dấu Hiệu quả cao.",
              )
            }
          />
        </View>
      </View>

      {/* Hệ thống */}
      <View style={styles.section}>
        <ThemedText type="caption" style={styles.sectionLabel}>
          Hệ thống
        </ThemedText>
        <View style={styles.groupCard}>
          <SettingRow
            icon={<Link />}
            title="Kết nối mạng xã hội"
            subtitle="Facebook, TikTok, Instagram, YouTube"
            onPress={() => router.push("/marketing/social-accounts" as Href)}
          />
          <SettingRow
            icon={<ShieldUser />}
            title="Phân quyền Marketing"
            subtitle="Quyền xem và quản trị dữ liệu"
            onPress={() =>
              openInfoSheet(
                "Phân quyền Marketing",
                "Quản trị viên xem toàn bộ trung tâm; Trưởng nhóm xem theo phạm vi nhóm; Nhân sự xem hiệu suất cá nhân và khai báo nội dung.",
              )
            }
          />
          <SettingRow
            icon={<Clock />}
            title="Lịch sử thay đổi"
            subtitle="Theo dõi chỉnh sửa dữ liệu"
            isLast
            onPress={() =>
              openInfoSheet(
                "Lịch sử thay đổi",
                "Ghi nhận mọi thao tác điều chỉnh chỉ tiêu, phân công khách hàng và cấu hình cảnh báo của quản trị viên.",
              )
            }
          />
        </View>
      </View>

      {/* Sheet: Chỉ tiêu tuyển sinh tháng */}
      <BottomSheetWindow
        visible={activeModal === "paid_goal"}
        title="Chỉ tiêu tuyển sinh tháng"
        heightRatio={0.32}
        onClose={() => setActiveModal(null)}
        footer={
          <FloatingActionBar
            placement="sheet"
            actions={[
              {
                label: upsertTarget.isPending ? "Đang lưu..." : "Lưu chỉ tiêu",
                requiresNetwork: true,
                variant: "primary",
                disabled: upsertTarget.isPending || isReadOnly || !canEditPaidGoal,
                onPress: () => {
                  const targetValue = parseInt(paidGoalInput, 10);
                  if (!Number.isFinite(targetValue) || targetValue <= 0) {
                    toast.show({
                      variant: "error",
                      message: "Vui lòng nhập số nguyên dương hợp lệ.",
                    });
                    return;
                  }
                  void upsertTarget
                    .mutateAsync({
                      targetType: "PAID_ENROLLMENT",
                      targetValue,
                      existingId:
                        targetsQuery.monthlyPaidTarget?.marketingTargetId,
                    })
                    .then(() => {
                      toast.show({
                        variant: "success",
                        message: "Đã cập nhật chỉ tiêu tuyển sinh tháng.",
                      });
                      setActiveModal(null);
                    })
                    .catch((err: unknown) => {
                      const msg =
                        err instanceof Error
                          ? err.message
                          : "Không thể lưu chỉ tiêu tuyển sinh.";
                      toast.show({ variant: "error", message: msg });
                    });
                },
              },
            ]}
          />
        }
      >
        <View style={styles.sheetForm}>
          <View style={styles.fieldGroup}>
            <ThemedText type="featureLabel">
              Mục tiêu học viên đóng phí trong tháng
            </ThemedText>
            <TextInput
              value={paidGoalInput}
              onChangeText={setPaidGoalInput}
              placeholder="Ví dụ: 20"
              keyboardType="number-pad"
              style={styles.inputBox}
            />
          </View>
        </View>
      </BottomSheetWindow>

      {/* Sheet: KPI sản xuất nội dung tuần */}
      <BottomSheetWindow
        visible={activeModal === "content_goal"}
        title="KPI sản xuất nội dung tuần"
        heightRatio={0.32}
        onClose={() => setActiveModal(null)}
        footer={
          <FloatingActionBar
            placement="sheet"
            actions={[
              {
                label: upsertTarget.isPending ? "Đang lưu..." : "Lưu KPI",
                requiresNetwork: true,
                variant: "primary",
                disabled: upsertTarget.isPending || isReadOnly || !canEditContentGoal,
                onPress: () => {
                  const targetValue = parseInt(contentGoalInput, 10);
                  if (!Number.isFinite(targetValue) || targetValue <= 0) {
                    toast.show({
                      variant: "error",
                      message: "Vui lòng nhập số nguyên dương hợp lệ.",
                    });
                    return;
                  }
                  void upsertTarget
                    .mutateAsync({
                      targetType: "CONTENT_PUBLISHED",
                      targetValue,
                      existingId:
                        targetsQuery.weeklyContentTarget?.marketingTargetId,
                    })
                    .then(() => {
                      toast.show({
                        variant: "success",
                        message: "Đã cập nhật KPI sản xuất nội dung tuần.",
                      });
                      setActiveModal(null);
                    })
                    .catch((err: unknown) => {
                      const msg =
                        err instanceof Error
                          ? err.message
                          : "Không thể lưu KPI sản xuất nội dung.";
                      toast.show({ variant: "error", message: msg });
                    });
                },
              },
            ]}
          />
        }
      >
        <View style={styles.sheetForm}>
          <View style={styles.fieldGroup}>
            <ThemedText type="featureLabel">
              KPI số nội dung xuất bản tuần
            </ThemedText>
            <TextInput
              value={contentGoalInput}
              onChangeText={setContentGoalInput}
              placeholder="Ví dụ: 10"
              keyboardType="number-pad"
              style={styles.inputBox}
            />
          </View>
        </View>
      </BottomSheetWindow>

      {/* Sheet: Cấu hình cảnh báo */}
      <BottomSheetWindow
        visible={activeModal === "alerts"}
        title="Cấu hình cảnh báo mặc định"
        onClose={() => setActiveModal(null)}
      >
        <View style={styles.rulesList}>
          {alertRules.map((rule) => (
            <View key={rule.id} style={styles.ruleRow}>
              <View style={styles.ruleCopy}>
                <ThemedText type="bodySmall" style={styles.ruleTitle}>
                  {rule.title}
                </ThemedText>
                <ThemedText type="caption" style={styles.muted}>
                  Hành động: {rule.actionLabel}
                </ThemedText>
              </View>
              <Switch
                value={rule.enabled}
                disabled={isReadOnly || !canUpdateTarget}
                onValueChange={() => toggleAlertRule(rule.id)}
                trackColor={{
                  false: Colors.light.divider,
                  true: Colors.light.primary,
                }}
                thumbColor={Colors.light.surface}
              />
            </View>
          ))}
        </View>
      </BottomSheetWindow>

      {/* Sheet: Thông tin quy tắc */}
      <BottomSheetWindow
        visible={activeModal === "info"}
        title={infoTitle}
        heightRatio={0.28}
        onClose={() => setActiveModal(null)}
      >
        <View style={styles.infoSheetBody}>
          <ThemedText type="bodySmall" style={styles.infoSheetText}>
            {infoDesc}
          </ThemedText>
        </View>
      </BottomSheetWindow>
    </StackScreenLayout>
  );
}

function SettingRow({
  icon,
  title,
  subtitle,
  loading = false,
  onPress,
  isLast = false,
}: {
  icon: AppIconElement;
  title: string;
  subtitle: string;
  loading?: boolean;
  onPress: () => void;
  isLast?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.settingRow,
        !isLast ? styles.rowBorder : null,
        activeEffect(pressed, "pressedHighlight"),
      ]}
    >
      <View style={styles.iconBox}>
        <AppIcon icon={icon} size={18} color={Colors.light.textSecondary} />
      </View>
      <View style={styles.rowCopy}>
        <ThemedText type="featureLabel">{title}</ThemedText>
        {loading ? (
          <SettingRowSubtitleSkeleton />
        ) : (
          <ThemedText type="caption" style={styles.muted}>
            {subtitle}
          </ThemedText>
        )}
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
    gap: 20,
  },
  section: {
    gap: 8,
  },
  sectionLabel: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    fontWeight: "600",
    paddingHorizontal: 4,
  },
  groupCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.65),
    overflow: "hidden",
  },
  settingRow: {
    minHeight: 62,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.light.divider,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    backgroundColor: hexToRgba(Colors.light.divider, 0.25),
    alignItems: "center",
    justifyContent: "center",
  },
  rowCopy: {
    flex: 1,
    gap: 2,
  },
  muted: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    fontWeight: "400",
  },
  sheetForm: {
    gap: 14,
    paddingBottom: 16,
  },
  fieldGroup: {
    gap: 6,
  },
  inputBox: {
    minHeight: 46,
    paddingHorizontal: 14,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
    ...typography.bodySmall,
    color: Colors.light.text,
  },
  rulesList: {
    gap: 12,
    paddingBottom: 16,
  },
  ruleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.light.divider,
  },
  ruleCopy: {
    flex: 1,
    gap: 2,
  },
  ruleTitle: {
    fontSize: 14,
    color: Colors.light.text,
  },
  infoSheetBody: {
    paddingBottom: 20,
  },
  infoSheetText: {
    color: Colors.light.text,
    lineHeight: 22,
  },
});
