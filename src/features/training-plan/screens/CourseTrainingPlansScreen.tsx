import { useLocalSearchParams, useRouter, type Href } from "expo-router";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";
import { Check, ChevronDown, ChevronRight, Plus } from "reicon-react-native";

import { Permission, useCan } from "@/features/authorization";
import { getApiErrorMessage } from "@/infrastructure/http/httpError";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";

const asHref = (path: string): Href => path as Href;
import { AppIcon } from "@/shared/ui/AppIcon";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import {
  AdminEmptyState,
  AdminSearchField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors, effects, radii, Spacing } from "@/theme";

import type { TrainingPlanSimpleResponse } from "../api/trainingPlan.dto";
import {
  groupTrainingPlansByLevel,
  type CoursePlanGroup,
} from "../domain/trainingPlanCourseGroups";
import {
  useCreateTrainingPlanAccessRule,
  useTrainingPlans,
} from "../queries/trainingPlanQueries";

function formatVnd(value: number) {
  return `${new Intl.NumberFormat("vi-VN").format(value)} đ`;
}

export function CourseTrainingPlansScreen() {
  const { courseId } = useLocalSearchParams<{ courseId: string }>();
  const router = useRouter();
  const toast = useToast();
  const canCreate = useCan(Permission.TRAINING_PLAN_ACCESS_RULE_CREATE);

  const linkedPlansQuery = useTrainingPlans({ courseId, size: 200 });
  const allPlansQuery = useTrainingPlans({ size: 200 });
  const createRule = useCreateTrainingPlanAccessRule();

  const [search, setSearch] = useState("");
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(
    () => new Set(),
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedPlanIds, setSelectedPlanIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [saving, setSaving] = useState(false);

  const linkedPlans = linkedPlansQuery.data?.content ?? [];

  const linkedPlanIdSet = useMemo(
    () => new Set(linkedPlans.map((plan) => plan.trainingPlanId)),
    [linkedPlans],
  );

  const groups = useMemo(
    () => groupTrainingPlansByLevel(linkedPlans, "ALL", search),
    [linkedPlans, search],
  );

  const pickerGroups = useMemo(
    () => groupTrainingPlansByLevel(allPlansQuery.data?.content ?? [], "ALL", ""),
    [allPlansQuery.data?.content],
  );

  const toggleGroup = (key: string) =>
    setCollapsedGroups((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const openPicker = () => {
    setSelectedPlanIds(new Set());
    setPickerOpen(true);
  };

  const togglePlanSelection = (trainingPlanId: string) => {
    if (linkedPlanIdSet.has(trainingPlanId)) return;
    setSelectedPlanIds((current) => {
      const next = new Set(current);
      if (next.has(trainingPlanId)) next.delete(trainingPlanId);
      else next.add(trainingPlanId);
      return next;
    });
  };

  const handleSaveSelected = async () => {
    if (!courseId || selectedPlanIds.size === 0) return;
    setSaving(true);
    try {
      await Promise.all(
        [...selectedPlanIds].map((trainingPlanId) =>
          createRule.mutateAsync({
            trainingPlanId,
            targetCourseId: courseId,
            sessionType: "STANDARD",
          }),
        ),
      );
      setPickerOpen(false);
      setSelectedPlanIds(new Set());
      toast.show({
        message: "Đã thêm gói học cho khóa học.",
        variant: "success",
      });
    } catch (error) {
      toast.show({
        message: getApiErrorMessage(error, "Không thể thêm gói học."),
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <StackScreenLayout title="Gói học" scrollEnabled={false}>
        <FlatList
          data={linkedPlansQuery.isError ? [] : groups}
          keyExtractor={(group) => group.key}
          contentContainerStyle={styles.content}
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={linkedPlansQuery.isRefetching}
              onRefresh={() => void linkedPlansQuery.refetch()}
              tintColor={Colors.light.primary}
            />
          }
          ListHeaderComponent={
            <View style={styles.searchRow}>
              <View style={styles.grow}>
                <AdminSearchField
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Tìm theo cấp độ, số tháng..."
                />
              </View>
              {canCreate ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Thêm gói học"
                  hitSlop={8}
                  pressRetentionOffset={12}
                  onPress={openPicker}
                  style={({ pressed }) => [
                    styles.add,
                    pressed && styles.addPressed,
                  ]}
                >
                  <AppIcon
                    icon={<Plus />}
                    size={26}
                    color={Colors.light.surface}
                  />
                </Pressable>
              ) : null}
            </View>
          }
          ListEmptyComponent={
            linkedPlansQuery.isPending ? (
              <View style={styles.state}>
                <ActivityIndicator color={Colors.light.primary} />
              </View>
            ) : (
              <AdminEmptyState
                message={
                  linkedPlansQuery.isError
                    ? "Không thể tải danh sách gói học."
                    : "Chưa có gói học nào cho khóa học này."
                }
              />
            )
          }
          renderItem={({ item: group }) => (
            <PlanGroupCard
              group={group}
              expanded={!collapsedGroups.has(group.key)}
              onToggle={() => toggleGroup(group.key)}
              onPress={(plan) =>
                router.push(
                  asHref(`/admin/training-plans/${plan.trainingPlanId}`),
                )
              }
            />
          )}
        />
      </StackScreenLayout>

      <BottomSheetWindow
        visible={pickerOpen}
        title="Chọn gói học"
        heightRatio={0.85}
        onClose={() => {
          if (!saving) setPickerOpen(false);
        }}
        footer={
          <FloatingActionBar
            placement="sheet"
            actions={[
              {
                label: "Hủy",
                variant: "secondary",
                disabled: saving,
                onPress: () => setPickerOpen(false),
              },
              {
                label:
                  selectedPlanIds.size > 0
                    ? `Lưu (${selectedPlanIds.size})`
                    : "Lưu",
                variant: "primary",
                disabled: selectedPlanIds.size === 0 || saving,
                loading: saving,
                onPress: () => void handleSaveSelected(),
              },
            ]}
          />
        }
      >
        <View style={styles.sheetList}>
          {allPlansQuery.isPending ? (
            <View style={styles.state}>
              <ActivityIndicator color={Colors.light.primary} />
            </View>
          ) : pickerGroups.length === 0 ? (
            <AdminEmptyState message="Chưa có gói học nào." />
          ) : (
            pickerGroups.map((group) => (
              <View key={group.key} style={styles.pickerGroup}>
                <ThemedText type="featureLabel" style={styles.pickerGroupTitle}>
                  {group.name}
                </ThemedText>
                <View style={styles.pickerGroupCard}>
                  {group.variants.map((plan, index) => {
                    const alreadyLinked = linkedPlanIdSet.has(
                      plan.trainingPlanId,
                    );
                    const checked =
                      alreadyLinked || selectedPlanIds.has(plan.trainingPlanId);
                    return (
                      <Pressable
                        key={plan.trainingPlanId}
                        accessibilityRole="checkbox"
                        accessibilityState={{
                          checked,
                          disabled: alreadyLinked,
                        }}
                        disabled={alreadyLinked}
                        onPress={() => togglePlanSelection(plan.trainingPlanId)}
                        style={({ pressed }) => [
                          styles.pickerRow,
                          index > 0 && styles.pickerRowBorder,
                          alreadyLinked && styles.pickerRowDisabled,
                          pressed && !alreadyLinked && styles.pressed,
                        ]}
                      >
                        <View style={styles.pickerInfo}>
                          <ThemedText type="body" style={styles.pickerTitle}>
                            {`${plan.durationMonths} tháng · ${plan.includedSessionCount} buổi`}
                          </ThemedText>
                          <ThemedText type="bodySmall" style={styles.pickerMeta}>
                            {formatVnd(plan.finalPrice)}
                            {alreadyLinked ? " · Đã thêm" : ""}
                          </ThemedText>
                        </View>
                        <View
                          style={[
                            styles.radio,
                            checked && styles.radioChecked,
                            alreadyLinked && styles.radioDisabled,
                          ]}
                        >
                          {checked ? (
                            <AppIcon
                              icon={<Check />}
                              size={14}
                              color={Colors.light.surface}
                            />
                          ) : null}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))
          )}
        </View>
      </BottomSheetWindow>
    </>
  );
}

function PlanGroupCard({
  group,
  expanded,
  onToggle,
  onPress,
}: {
  group: CoursePlanGroup;
  expanded: boolean;
  onToggle: () => void;
  onPress: (plan: TrainingPlanSimpleResponse) => void;
}) {
  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`${expanded ? "Thu gọn" : "Mở rộng"} ${group.name}`}
        onPress={onToggle}
        style={({ pressed }) => [styles.groupHeader, pressed && styles.pressed]}
      >
        <View style={styles.groupTitle}>
          <ThemedText type="body" style={styles.groupName}>
            {group.name}
          </ThemedText>
          <ThemedText type="featureLabel" style={styles.meta}>
            {`${group.variants.length} gói`}
          </ThemedText>
        </View>
        <AppIcon
          icon={expanded ? <ChevronDown /> : <ChevronRight />}
          size={18}
          color={Colors.light.textSecondary}
        />
      </Pressable>
      {expanded
        ? group.variants.map((plan) => (
            <Pressable
              key={plan.trainingPlanId}
              accessibilityRole="button"
              accessibilityLabel={`Xem gói ${plan.durationMonths} tháng, ${group.name}`}
              onPress={() => onPress(plan)}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <View style={styles.rowMain}>
                <ThemedText type="body">
                  {`${plan.durationMonths} tháng · ${plan.includedSessionCount} buổi`}
                </ThemedText>
                <ThemedText type="bodySmall" style={styles.meta}>
                  {formatVnd(plan.finalPrice)}
                </ThemedText>
              </View>
              <AppIcon
                icon={<ChevronRight />}
                size={16}
                color={Colors.light.textSecondary}
              />
            </Pressable>
          ))
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 16,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.six,
    gap: Spacing.three,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
  },
  grow: { flex: 1 },
  add: {
    width: 50,
    height: 50,
    borderRadius: radii.md,
    backgroundColor: Colors.light.primary,
    alignItems: "center",
    justifyContent: "center",
    ...effects.soft,
  },
  addPressed: { opacity: 0.88, transform: [{ scale: 0.96 }] },
  state: { paddingVertical: 48, alignItems: "center" },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.light.divider,
    overflow: "hidden",
    ...effects.soft,
  },
  groupHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  groupTitle: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8 },
  groupName: { color: Colors.light.text },
  meta: { color: Colors.light.textSecondary },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.light.divider,
  },
  rowMain: { flex: 1, gap: 2 },
  pressed: { opacity: 0.72 },
  sheetList: {
    paddingTop: 8,
    gap: 16,
  },
  pickerGroup: {
    gap: 8,
  },
  pickerGroupTitle: {
    color: Colors.light.textSecondary,
    paddingHorizontal: 4,
  },
  pickerGroupCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.light.divider,
    overflow: "hidden",
  },
  pickerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  pickerRowBorder: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.light.divider,
  },
  pickerRowDisabled: {
    opacity: 0.55,
  },
  pickerInfo: {
    flex: 1,
    gap: 2,
  },
  pickerTitle: {
    color: Colors.light.text,
  },
  pickerMeta: {
    color: Colors.light.textSecondary,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: Colors.light.divider,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.light.surface,
  },
  radioChecked: {
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.primary,
  },
  radioDisabled: {
    borderColor: Colors.light.textSecondary,
    backgroundColor: Colors.light.textSecondary,
  },
});
