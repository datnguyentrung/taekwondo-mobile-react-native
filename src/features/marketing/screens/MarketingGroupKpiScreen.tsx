import { useEffect, useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import { useRouter } from "expo-router";

import { DefaultHeaderActions } from "@/routes/navigation/components/DefaultHeaderActions";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import { MarketingDetailSkeleton } from "../components/MarketingSkeletons";
import { Colors, hexToRgba, radii, typography } from "@/theme";
import { marketingApi } from "../api/marketing.api";
import { mapTeamDtoToGroup } from "../api/marketing.mapper";
import { useMarketingStore } from "../store/marketing.store";

function formatDateIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getCurrentMonthRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return { periodStart: formatDateIso(start), periodEnd: formatDateIso(end) };
}

function getCurrentWeekRange() {
  const now = new Date();
  const day = now.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const start = new Date(now);
  start.setDate(now.getDate() + diffToMonday);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return { periodStart: formatDateIso(start), periodEnd: formatDateIso(end) };
}

export function MarketingGroupKpiScreen({ groupId }: { groupId: string }) {
  const router = useRouter();
  const toast = useToast();
  const cachedGroup = useMarketingStore((s) =>
    s.groups.find((g) => g.id === groupId),
  );
  const fetchGroups = useMarketingStore((s) => s.fetchGroups);

  const [teamName, setTeamName] = useState(cachedGroup?.name ?? "Nhóm Marketing");
  const [memberCount, setMemberCount] = useState(cachedGroup?.memberCount ?? 0);
  const [leaderName, setLeaderName] = useState(
    cachedGroup?.leaderName ?? "Chưa phân công",
  );

  const [enrollmentTarget, setEnrollmentTarget] = useState("20");
  const [contentTarget, setContentTarget] = useState("8");
  const [enrollmentTargetId, setEnrollmentTargetId] = useState<string | null>(null);
  const [contentTargetId, setContentTargetId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      marketingApi.getTeamById(groupId).catch(() => null),
      marketingApi.getTeamTargetProgress(groupId).catch(() => null),
    ])
      .then(([teamDto, progressRaw]) => {
        if (!active) return;
        if (teamDto) {
          const mapped = mapTeamDtoToGroup(teamDto);
          setTeamName(mapped.name);
          setMemberCount(mapped.memberCount);
          setLeaderName(mapped.leaderName);
        }

        const rows = Array.isArray(progressRaw)
          ? progressRaw
          : Array.isArray(progressRaw?.content)
            ? progressRaw.content
            : [];

        const paid = rows.find(
          (r: Record<string, any>) => r.targetType === "PAID_ENROLLMENT",
        );
        const content = rows.find(
          (r: Record<string, any>) => r.targetType === "CONTENT_PUBLISHED",
        );
        if (paid) {
          if (paid.targetValue != null) setEnrollmentTarget(String(paid.targetValue));
          if (paid.marketingTargetId) setEnrollmentTargetId(String(paid.marketingTargetId));
        }
        if (content) {
          if (content.targetValue != null) setContentTarget(String(content.targetValue));
          if (content.marketingTargetId) setContentTargetId(String(content.marketingTargetId));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [groupId]);

  const parsedEnrollment = parseInt(enrollmentTarget, 10);
  const parsedContent = parseInt(contentTarget, 10);
  const canSave =
    !Number.isNaN(parsedEnrollment) &&
    parsedEnrollment > 0 &&
    !Number.isNaN(parsedContent) &&
    parsedContent > 0 &&
    !saving;

  const handleSave = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      const monthRange = getCurrentMonthRange();
      const weekRange = getCurrentWeekRange();

      const enrollmentPayload = {
        scope: "TEAM",
        marketingTeamId: groupId,
        targetType: "PAID_ENROLLMENT",
        periodType: "MONTHLY",
        ...monthRange,
        targetValue: parsedEnrollment,
      };
      const contentPayload = {
        scope: "TEAM",
        marketingTeamId: groupId,
        targetType: "CONTENT_PUBLISHED",
        periodType: "WEEKLY",
        ...weekRange,
        targetValue: parsedContent,
      };

      await Promise.all([
        enrollmentTargetId
          ? marketingApi.updateTarget(enrollmentTargetId, enrollmentPayload)
          : marketingApi.createTarget(enrollmentPayload),
        contentTargetId
          ? marketingApi.updateTarget(contentTargetId, contentPayload)
          : marketingApi.createTarget(contentPayload),
      ]);

      toast.show({
        message: "Đã lưu chỉ tiêu KPI nhóm",
        variant: "success",
      });
      void fetchGroups();
      router.back();
    } catch (err) {
      toast.show({
        message:
          err instanceof Error
            ? err.message
            : "Không thể lưu chỉ tiêu KPI nhóm",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <StackScreenLayout
      title="Thiết lập KPI nhóm"
      keyboardAware
      rightActions={<DefaultHeaderActions />}
      contentContainerStyle={styles.scrollContent}
      floatingContent={
        <FloatingActionBar
          actions={[
            {
              label: "Lưu chỉ tiêu nhóm",
              requiresNetwork: true,
              variant: "primary",
              disabled: !canSave,
              loading: saving,
              onPress: () => void handleSave(),
            },
          ]}
        />
      }
    >
      <View style={styles.headerCard}>
        <ThemedText type="title">{teamName}</ThemedText>
        <ThemedText type="caption" style={styles.mutedText}>
          {memberCount} thành viên · Trưởng nhóm: {leaderName}
        </ThemedText>
      </View>

      {loading ? (
        <MarketingDetailSkeleton />
      ) : (
        <>
          {/* KPI tuyển sinh */}
          <View style={styles.sectionBlock}>
            <ThemedText type="title">KPI tuyển sinh</ThemedText>
            <View style={styles.kpiCard}>
              <ThemedText type="bodySmall" style={styles.mutedText}>
                Số học viên mới đã đóng phí
              </ThemedText>
              <View style={styles.inputRow}>
                <TextInput
                  value={enrollmentTarget}
                  onChangeText={setEnrollmentTarget}
                  keyboardType="number-pad"
                  placeholder="20"
                  placeholderTextColor={Colors.light.textSecondary}
                  style={styles.numberInput}
                />
                <View style={styles.periodBadge}>
                  <ThemedText type="featureLabel">Tháng</ThemedText>
                </View>
              </View>
              <ThemedText type="caption" style={styles.mutedText}>
                Tính khi học viên hoàn tất đăng ký và đóng phí.
              </ThemedText>
            </View>
          </View>

          {/* KPI nội dung */}
          <View style={styles.sectionBlock}>
            <ThemedText type="title">KPI nội dung</ThemedText>
            <View style={styles.kpiCard}>
              <ThemedText type="bodySmall" style={styles.mutedText}>
                Số lượt xuất bản nội dung
              </ThemedText>
              <View style={styles.inputRow}>
                <TextInput
                  value={contentTarget}
                  onChangeText={setContentTarget}
                  keyboardType="number-pad"
                  placeholder="8"
                  placeholderTextColor={Colors.light.textSecondary}
                  style={styles.numberInput}
                />
                <View style={styles.periodBadge}>
                  <ThemedText type="featureLabel">Tuần</ThemedText>
                </View>
              </View>
              <ThemedText type="caption" style={styles.mutedText}>
                Tính nội dung xuất bản hợp lệ của nhóm.
              </ThemedText>
            </View>
          </View>
        </>
      )}
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 120,
    gap: 18,
  },
  headerCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.7),
    padding: 14,
    gap: 4,
  },
  mutedText: {
    color: Colors.light.textSecondary,
  },
  sectionBlock: {
    gap: 10,
  },
  kpiCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.7),
    padding: 14,
    gap: 10,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  numberInput: {
    flex: 1,
    minHeight: 46,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.9),
    backgroundColor: Colors.light.surface,
    paddingHorizontal: 14,
    fontSize: 18,
    fontWeight: "700",
    fontFamily: typography.title.fontFamily,
    color: Colors.light.text,
  },
  periodBadge: {
    minHeight: 46,
    paddingHorizontal: 18,
    borderRadius: radii.md,
    backgroundColor: Colors.light.backgroundElement,
    alignItems: "center",
    justifyContent: "center",
  },
});
