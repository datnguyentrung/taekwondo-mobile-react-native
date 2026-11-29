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
import { useRouter, type Href } from "expo-router";

import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AppIcon } from "@/shared/ui/AppIcon";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import {
  Colors,
  activeEffect,
  hexToRgba,
  radii,
  typography,
} from "@/theme";
import type { AppIconElement } from "@/theme/icons";
import { useMarketingStore } from "../store/marketing.store";

type ActiveSettingModal = "goals" | "alerts" | "info" | null;

export function MarketingSettingsScreen() {
  const router = useRouter();
  const monthlyPaidTarget = useMarketingStore((s) => s.monthlyPaidTarget);
  const weeklyContentTarget = useMarketingStore((s) => s.weeklyContentTarget);
  const alertRules = useMarketingStore((s) => s.alertRules);
  const toggleAlertRule = useMarketingStore((s) => s.toggleAlertRule);
  const updateGoals = useMarketingStore((s) => s.updateGoals);

  const [activeModal, setActiveModal] = useState<ActiveSettingModal>(null);
  const [infoTitle, setInfoTitle] = useState("");
  const [infoDesc, setInfoDesc] = useState("");
  const [paidGoalInput, setPaidGoalInput] = useState(String(monthlyPaidTarget));
  const [contentGoalInput, setContentGoalInput] = useState(
    String(weeklyContentTarget),
  );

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
            subtitle="Theo tháng, quý, nhóm và nhân sự"
            onPress={() => {
              setPaidGoalInput(String(monthlyPaidTarget));
              setContentGoalInput(String(weeklyContentTarget));
              setActiveModal("goals");
            }}
          />
          <SettingRow
            icon={<Video />}
            title="KPI sản xuất nội dung"
            subtitle="Số lượng nội dung theo tuần"
            onPress={() => {
              setPaidGoalInput(String(monthlyPaidTarget));
              setContentGoalInput(String(weeklyContentTarget));
              setActiveModal("goals");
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
            subtitle="Facebook, TikTok, YouTube"
            onPress={() =>
              openInfoSheet(
                "Kết nối mạng xã hội",
                "Hỗ trợ đồng bộ lượt xem, lượt thích, bình luận và chia sẻ theo quyền API của Facebook Page, TikTok Business và YouTube Studio.",
              )
            }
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

      {/* Sheet: Chỉ tiêu & KPI */}
      <BottomSheetWindow
        visible={activeModal === "goals"}
        title="Cấu hình mục tiêu Marketing"
        heightRatio={0.4}
        onClose={() => setActiveModal(null)}
        footer={
          <FloatingActionBar
            placement="sheet"
            actions={[
              {
                label: "Lưu mục tiêu",
                variant: "primary",
                onPress: () => {
                  const p = parseInt(paidGoalInput, 10) || monthlyPaidTarget;
                  const c = parseInt(contentGoalInput, 10) || weeklyContentTarget;
                  updateGoals(p, c);
                  setActiveModal(null);
                },
              },
            ]}
          />
        }
      >
        <View style={styles.sheetForm}>
          <View style={styles.fieldGroup}>
            <ThemedText type="featureLabel">
              Mục tiêu học viên đóng phí tháng
            </ThemedText>
            <TextInput
              value={paidGoalInput}
              onChangeText={setPaidGoalInput}
              keyboardType="number-pad"
              style={styles.inputBox}
            />
          </View>
          <View style={styles.fieldGroup}>
            <ThemedText type="featureLabel">
              KPI số nội dung xuất bản tuần
            </ThemedText>
            <TextInput
              value={contentGoalInput}
              onChangeText={setContentGoalInput}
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
  onPress,
  isLast = false,
}: {
  icon: AppIconElement;
  title: string;
  subtitle: string;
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
        <ThemedText type="caption" style={styles.muted}>
          {subtitle}
        </ThemedText>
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
