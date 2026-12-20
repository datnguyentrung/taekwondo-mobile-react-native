import { useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Permission, useCan } from "@/features/authorization";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import {
  FloatingActionBar,
  type FloatingActionItem,
} from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import {
  AdminButton,
  AdminChip,
  AdminEmptyState,
  AdminField,
  AdminListRow,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { getApiErrorMessage } from "@/infrastructure/http/httpError";
import { Colors, Spacing } from "@/theme";
import { TrainingPlanListSkeleton } from "../components/TrainingPlanSkeletons";
import type {
  AddonStatus,
  TrainingPlanAddonSimpleResponse,
} from "../api/trainingPlan.dto";
import {
  useCreateTrainingPlanAddon,
  useDeleteTrainingPlanAddon,
  useTrainingPlan,
  useTrainingPlanAddons,
  useUpdateTrainingPlanAddon,
} from "../queries/trainingPlanQueries";

function isValidAddonInput(name: string, extra: string, price: string): boolean {
  return (
    Boolean(name.trim()) &&
    /^\d+$/.test(extra) &&
    Number(extra) > 0 &&
    Number.isFinite(Number(price)) &&
    Number(price) >= 0
  );
}

export function TrainingPlanConfigurationScreen() {
  const { trainingPlanId } = useLocalSearchParams<{ trainingPlanId: string }>();
  const toast = useToast();
  const plan = useTrainingPlan(trainingPlanId);
  const query = useTrainingPlanAddons({ trainingPlanId, size: 100 });
  const create = useCreateTrainingPlanAddon();
  const update = useUpdateTrainingPlanAddon();
  const remove = useDeleteTrainingPlanAddon();
  const canCreate = useCan(Permission.TRAINING_PLAN_ADDON_CREATE);
  const canUpdate = useCan(Permission.TRAINING_PLAN_ADDON_UPDATE);
  const canDelete = useCan(Permission.TRAINING_PLAN_ADDON_DELETE);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<TrainingPlanAddonSimpleResponse>();
  const [name, setName] = useState("");
  const [extra, setExtra] = useState("1");
  const [price, setPrice] = useState("0");
  const [status, setStatus] = useState<AddonStatus>("ACTIVE");
  const [deleting, setDeleting] = useState(false);

  const canSave = editing ? canUpdate : canCreate;
  const isSaving = create.isPending || update.isPending;
  const isValid = isValidAddonInput(name, extra, price);

  function openSheet(item?: TrainingPlanAddonSimpleResponse) {
    setEditing(item);
    setName(item?.name ?? "");
    setExtra(String(item?.extraSessionsPerWeek ?? 1));
    setPrice(String(item?.price ?? 0));
    setStatus(item?.status ?? "ACTIVE");
    setOpen(true);
  }

  async function save() {
    try {
      const request = {
        name: name.trim(),
        extraSessionsPerWeek: Number(extra),
        price: Number(price),
        status,
      };
      if (editing) {
        await update.mutateAsync({ id: editing.trainingPlanAddonId, request });
      } else {
        await create.mutateAsync({ ...request, trainingPlanId });
      }
      setOpen(false);
      toast.show({ message: "Đã lưu add-on.", variant: "success" });
    } catch (e) {
      toast.show({
        message: getApiErrorMessage(e, "Không thể lưu add-on."),
        variant: "error",
      });
    }
  }

  async function destroy() {
    if (!editing) return;
    try {
      await remove.mutateAsync({ id: editing.trainingPlanAddonId });
      setDeleting(false);
      setOpen(false);
    } catch (e) {
      setDeleting(false);
      toast.show({
        message: getApiErrorMessage(e, "Không thể xóa add-on."),
        variant: "error",
      });
    }
  }

  const sheetActions: FloatingActionItem[] = [];
  if (!editing && canCreate) {
    sheetActions.push({
      label: "Hủy",
      accessibilityLabel: "Hủy",
      variant: "outline",
      disabled: isSaving,
      onPress: () => setOpen(false),
      flex: 1,
    });
  }
  if (editing && canDelete) {
    sheetActions.push({
      label: "Xóa",
      requiresNetwork: true,
      accessibilityLabel: "Xóa add-on",
      variant: "danger",
      disabled: isSaving || remove.isPending,
      onPress: () => setDeleting(true),
      flex: 1,
    });
  }
  if (canSave) {
    sheetActions.push({
      label: "Lưu",
      requiresNetwork: true,
      accessibilityLabel: "Lưu add-on",
      variant: "primary",
      loading: isSaving,
      disabled: !isValid,
      onPress: () => void save(),
      flex: 1.3,
    });
  }

  return (
    <>
      <StackScreenLayout
        title="Add-on gói học"
        onRefresh={async () => {
          await query.refetch();
        }}
        refreshing={query.isRefetching}
        floatingContent={
          canCreate ? (
            <FloatingActionBar
              actions={[
                {
                  label: "Thêm add-on",
                  accessibilityLabel: "Thêm add-on",
                  variant: "primary",
                  onPress: () => openSheet(),
                },
              ]}
            />
          ) : undefined
        }
      >
        <View
          style={[
            styles.content,
            canCreate ? styles.contentWithFloatingBar : styles.contentDefaultBottom,
          ]}
        >
          {plan.data?.course.name ? (
            <ThemedText type="body">{plan.data.course.name}</ThemedText>
          ) : null}
          <ThemedText type="bodySmall" style={styles.hint}>
            Add-on chỉ tăng số buổi tiêu chuẩn mỗi tuần.
          </ThemedText>
          {query.isPending ? (
            <TrainingPlanListSkeleton count={3} />
          ) : query.isError ? (
            <AdminButton label="Thử lại" onPress={() => void query.refetch()} />
          ) : !query.data?.content.length ? (
            <AdminEmptyState message="Chưa có add-on." />
          ) : (
            query.data.content.map((item) => (
              <AdminListRow
                key={item.trainingPlanAddonId}
                title={item.name}
                subtitle={`+${item.extraSessionsPerWeek} buổi tiêu chuẩn/tuần · ${item.price.toLocaleString("vi-VN")} đ`}
                onPress={() => openSheet(item)}
              />
            ))
          )}
        </View>
      </StackScreenLayout>

      <BottomSheetWindow
        visible={open}
        title={editing ? "Chi tiết add-on" : "Thêm add-on"}
        onClose={() => setOpen(false)}
        overlay={
          <ConfirmationDialog requiresNetwork
            presentation="inline"
            visible={deleting}
            title="Xóa add-on?"
            description="Thao tác này không thể hoàn tác."
            confirmLabel="Xóa"
            confirmVariant="danger"
            pending={remove.isPending}
            onCancel={() => setDeleting(false)}
            onConfirm={() => void destroy()}
          />
        }
        footer={
          sheetActions.length ? (
            <FloatingActionBar placement="sheet" actions={sheetActions} />
          ) : undefined
        }
      >
        <View style={styles.sheetForm}>
          <AdminField
            label="Tên add-on"
            value={name}
            onChangeText={setName}
            editable={canSave}
          />
          <View style={styles.fieldRow}>
            <AdminField
              style={styles.halfField}
              label="Buổi tiêu chuẩn tăng thêm/tuần"
              value={extra}
              onChangeText={setExtra}
              keyboardType="numeric"
              editable={canSave}
            />
            <AdminField
              style={styles.halfField}
              label="Giá (đ)"
              value={price}
              onChangeText={setPrice}
              keyboardType="numeric"
              editable={canSave}
            />
          </View>
          <View style={styles.chipRow}>
            <AdminChip
              label="Đang bán"
              selected={status === "ACTIVE"}
              onPress={canSave ? () => setStatus("ACTIVE") : undefined}
            />
            <AdminChip
              label="Tạm dừng"
              selected={status === "INACTIVE"}
              onPress={canSave ? () => setStatus("INACTIVE") : undefined}
            />
          </View>
        </View>
      </BottomSheetWindow>
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 12,
    paddingHorizontal: 16,
    gap: 16,
  },
  contentWithFloatingBar: {
    paddingBottom: 140,
  },
  contentDefaultBottom: {
    paddingBottom: 32,
  },
  hint: {
    color: Colors.light.textSecondary,
  },
  sheetForm: {
    paddingTop: 16,
    paddingBottom: 24,
    gap: 16,
  },
  fieldRow: {
    flexDirection: "row",
    gap: Spacing.two,
    alignItems: "flex-end",
  },
  halfField: {
    flex: 1,
    minWidth: 0,
  },
  chipRow: {
    flexDirection: "row",
    gap: Spacing.two,
  },
});
