import { useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { Calendar, Check, Users2 } from "reicon-react-native";

import { Permission, useCan } from "@/features/authorization";
import { useIsReadOnly } from "@/infrastructure/query/connectivity";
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
import {
  LEAD_SOURCE_LABELS,
  LEAD_STATUS_META,
} from "../constants/marketing.constants";
import { useMarketingStore } from "../store/marketing.store";

const QUICK_SCHEDULE_PRESETS = [
  "Hôm nay, 17:00",
  "Ngày mai, 09:00",
  "Ngày mai, 15:00",
  "Cuối tuần, 09:30",
];

export function LeadDetailScreen({ leadId }: { leadId: string }) {
  const canUpdateLead = useCan(Permission.LEAD_UPDATE);
  const isReadOnly = useIsReadOnly();
  const leads = useMarketingStore((s) => s.leads);
  const staff = useMarketingStore((s) => s.staff);
  const reassignLead = useMarketingStore((s) => s.reassignLead);
  const scheduleLeadCare = useMarketingStore((s) => s.scheduleLeadCare);

  const lead = leads.find((l) => l.id === leadId) ?? leads[0];

  const [reassignOpen, setReassignOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [customSchedule, setCustomSchedule] = useState(lead?.nextCareAt ?? "");

  if (!lead) {
    return (
      <StackScreenLayout title="Chi tiết ghi danh">
        <ThemedText type="bodySmall">Không tìm thấy thông tin học viên.</ThemedText>
      </StackScreenLayout>
    );
  }

  const statusMeta = LEAD_STATUS_META[lead.status];
  const statusColor =
    statusMeta.tone === "success"
      ? Colors.light.success
      : statusMeta.tone === "error"
        ? Colors.light.error
        : statusMeta.tone === "warning"
          ? Colors.light.warning
          : Colors.light.accent;

  return (
    <StackScreenLayout
      title="Chi tiết ghi danh"
      contentContainerStyle={styles.scrollContent}
      floatingContent={
        canUpdateLead ? (
          <FloatingActionBar
            actions={[
              {
                label: "Đổi người phụ trách",
                requiresNetwork: true,
                disabled: isReadOnly,
                variant: "outline",
                icon: <AppIcon icon={<Users2 />} size={18} color={Colors.light.text} />,
                onPress: () => setReassignOpen(true),
                style: styles.outlineActionBtn,
                textStyle: styles.outlineActionText,
              },
              {
                label: "Đặt lịch chăm sóc",
                requiresNetwork: true,
                disabled: isReadOnly,
                variant: "outline",
                icon: <AppIcon icon={<Calendar />} size={18} color={Colors.light.text} />,
                onPress: () => {
                  setCustomSchedule(lead.nextCareAt);
                  setScheduleOpen(true);
                },
                style: styles.outlineActionBtn,
                textStyle: styles.outlineActionText,
              },
            ]}
          />
        ) : undefined
      }
    >
      {/* Header profile */}
      <View style={styles.profileRow}>
        <UserAvatar name={lead.studentName} mode="initials" size={56} />
        <View style={styles.profileCopy}>
          <ThemedText type="heading" style={styles.name}>
            {lead.studentName}
          </ThemedText>
          <ThemedText type="bodySmall" style={styles.muted}>
            {lead.age} tuổi · {lead.branchName}
          </ThemedText>
          <ThemedText
            type="caption"
            style={[styles.statusText, { color: statusColor }]}
          >
            {statusMeta.label}
          </ThemedText>
        </View>
      </View>

      <View style={styles.divider} />

      {/* Key-value info rows */}
      <View style={styles.infoBlock}>
        <InfoRow label="Nguồn khách hàng" value={LEAD_SOURCE_LABELS[lead.source]} />
        {lead.referrerName ? (
          <InfoRow label="Người giới thiệu" value={lead.referrerName} />
        ) : null}
        <InfoRow label="Người phụ trách" value={lead.assigneeName} />
        <InfoRow label="SĐT phụ huynh" value={lead.parentPhoneMasked} />
        <InfoRow label="Tiến độ tập thử" value={lead.trialProgress} />
        <InfoRow label="Lịch chăm sóc tiếp theo" value={lead.nextCareAt} />
      </View>

      <View style={styles.divider} />

      {/* Lịch sử chăm sóc */}
      <View style={styles.timelineSection}>
        <ThemedText type="title">Lịch sử chăm sóc</ThemedText>
        <View style={styles.timelineList}>
          {lead.timeline.map((event, idx) => {
            const isLast = idx === lead.timeline.length - 1;
            return (
              <View key={event.id} style={styles.timelineItem}>
                <View style={styles.timelineRail}>
                  <ThemedText type="caption" style={styles.stepNum}>
                    {event.step}
                  </ThemedText>
                  {!isLast ? <View style={styles.railLine} /> : null}
                </View>
                <View style={styles.timelineCopy}>
                  <ThemedText type="featureLabel">{event.title}</ThemedText>
                  <ThemedText type="bodySmall" style={styles.muted}>
                    {event.meta}
                  </ThemedText>
                </View>
              </View>
            );
          })}
        </View>
      </View>

      {/* Sheet: Đổi người phụ trách */}
      <BottomSheetWindow
        visible={reassignOpen}
        title="Đổi người phụ trách" keyboardAware={false}
        onClose={() => setReassignOpen(false)}
      >
        <View style={styles.sheetList}>
          {staff.map((member) => {
            const selected = member.id === lead.assigneeId;
            return (
              <Pressable
                key={member.id}
                accessibilityRole="button"
                onPress={() => {
                  reassignLead(lead.id, member.id);
                  setReassignOpen(false);
                }}
                style={({ pressed }) => [
                  styles.sheetRow,
                  selected && styles.sheetRowSelected,
                  activeEffect(pressed, "pressedHighlight"),
                ]}
              >
                <View style={styles.sheetStaffLeft}>
                  <UserAvatar name={member.name} mode="initials" size={32} />
                  <ThemedText type="bodySmall">{member.name}</ThemedText>
                </View>
                {selected ? (
                  <AppIcon icon={<Check />} size={16} color={Colors.light.primary} />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </BottomSheetWindow>

      {/* Sheet: Đặt lịch chăm sóc */}
      <BottomSheetWindow
        visible={scheduleOpen}
        title="Đặt lịch chăm sóc"
        onClose={() => setScheduleOpen(false)}
        footer={
          <FloatingActionBar
            placement="sheet"
            actions={[
              {
                label: "Lưu lịch hẹn",
                requiresNetwork: true,
                variant: "primary",
                disabled: customSchedule.trim().length === 0,
                onPress: () => {
                  scheduleLeadCare(lead.id, customSchedule.trim());
                  setScheduleOpen(false);
                },
              },
            ]}
          />
        }
      >
        <View style={styles.scheduleForm}>
          <ThemedText type="featureLabel">Chọn nhanh</ThemedText>
          <View style={styles.presetWrap}>
            {QUICK_SCHEDULE_PRESETS.map((preset) => (
              <Pressable
                key={preset}
                accessibilityRole="button"
                onPress={() => setCustomSchedule(preset)}
                style={({ pressed }) => [
                  styles.presetChip,
                  customSchedule === preset && styles.presetChipActive,
                  activeEffect(pressed, "pressedScale"),
                ]}
              >
                <ThemedText
                  type="caption"
                  style={
                    customSchedule === preset
                      ? styles.presetTextActive
                      : styles.presetText
                  }
                >
                  {preset}
                </ThemedText>
              </Pressable>
            ))}
          </View>
          <ThemedText type="featureLabel">Hoặc nhập thời gian</ThemedText>
          <TextInput
            value={customSchedule}
            onChangeText={setCustomSchedule}
            placeholder="Ví dụ: 30/11, 09:00"
            placeholderTextColor={Colors.light.textSecondary}
            style={styles.scheduleInput}
          />
        </View>
      </BottomSheetWindow>
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: 18,
    paddingHorizontal: 20,
    paddingBottom: 110,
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
    color: Colors.light.text,
    fontWeight: "700",
  },
  muted: {
    color: Colors.light.textSecondary,
    fontSize: 13,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "700",
    marginTop: 2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
  },
  infoBlock: {
    gap: 12,
  },
  timelineSection: {
    gap: 14,
  },
  timelineList: {
    gap: 4,
  },
  timelineItem: {
    flexDirection: "row",
    gap: 12,
    minHeight: 56,
  },
  timelineRail: {
    width: 24,
    alignItems: "center",
  },
  stepNum: {
    color: Colors.light.textSecondary,
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 22,
  },
  railLine: {
    width: 1,
    flex: 1,
    backgroundColor: Colors.light.divider,
    marginVertical: 4,
  },
  timelineCopy: {
    flex: 1,
    gap: 2,
    paddingBottom: 14,
  },
  outlineActionBtn: {
    backgroundColor: Colors.light.surface,
    borderColor: Colors.light.divider,
  },
  outlineActionText: {
    color: Colors.light.text,
    fontSize: 14,
  },
  sheetList: {
    gap: 4,
    paddingBottom: 16,
  },
  sheetRow: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    borderRadius: radii.md,
  },
  sheetRowSelected: {
    backgroundColor: hexToRgba(Colors.light.primary, 0.08),
  },
  sheetStaffLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  scheduleForm: {
    gap: 12,
    paddingBottom: 16,
  },
  presetWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
  },
  presetChipActive: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  presetText: {
    color: Colors.light.text,
    fontSize: 12,
  },
  presetTextActive: {
    color: Colors.light.surface,
    fontSize: 12,
    fontWeight: "600",
  },
  scheduleInput: {
    minHeight: 46,
    paddingHorizontal: 14,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
    ...typography.bodySmall,
    color: Colors.light.text,
  },
});
