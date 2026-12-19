import { useMemo } from "react";
import { StyleSheet, View } from "react-native";

import {
  BranchListCard,
  useBranches,
  type BranchSimpleResponse,
} from "@/features/branch";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { ThemedText } from "@/shared/ui/ThemedText";
import {
  AdminButton,
  AdminEmptyState,
  AdminLoadingState,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors, radii } from "@/theme";

type BranchPickerSheetProps = {
  visible: boolean;
  selectedBranchId?: number | null;
  onSelect: (branch: BranchSimpleResponse) => void;
  onClose: () => void;
};

export function BranchPickerSheet({
  visible,
  selectedBranchId,
  onSelect,
  onClose,
}: BranchPickerSheetProps) {
  const query = useBranches();

  const branches = useMemo(
    () =>
      (query.data?.content ?? []).filter(
        (branch) => branch.status === "OPERATING",
      ),
    [query.data?.content],
  );

  return (
    <BottomSheetWindow
      visible={visible}
      title="Chọn cơ sở"
      heightRatio={0.78}
      accessibilityLabel="Chọn cơ sở"
      onClose={onClose}
    >
      <View style={styles.body}>
        {query.isLoading ? (
          <AdminLoadingState />
        ) : query.isError ? (
          <View style={styles.stateBox}>
            <AdminEmptyState message="Không thể tải danh sách cơ sở." />
            <AdminButton
              label="Thử lại"
              variant="secondary"
              onPress={() => void query.refetch()}
            />
          </View>
        ) : branches.length === 0 ? (
          <AdminEmptyState message="Chưa có cơ sở đang hoạt động." />
        ) : (
          branches.map((branch) => {
            const selected = branch.branchId === selectedBranchId;
            return (
              <View
                key={branch.branchId}
                style={[styles.cardWrap, selected && styles.cardWrapSelected]}
              >
                <BranchListCard
                  branch={branch}
                  onPress={() => {
                    onSelect(branch);
                    onClose();
                  }}
                />
                {selected ? (
                  <ThemedText type="caption" style={styles.selectedBadge}>
                    Đang chọn
                  </ThemedText>
                ) : null}
              </View>
            );
          })
        )}
      </View>
    </BottomSheetWindow>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: 12,
    paddingTop: 12,
    paddingBottom: 24,
  },
  stateBox: {
    gap: 12,
    alignItems: "center",
  },
  cardWrap: {
    borderRadius: radii.xl,
    overflow: "hidden",
  },
  cardWrapSelected: {
    borderWidth: 1.5,
    borderColor: Colors.light.primary,
  },
  selectedBadge: {
    position: "absolute",
    top: 10,
    right: 14,
    color: Colors.light.primary,
    fontWeight: "700",
  },
});
