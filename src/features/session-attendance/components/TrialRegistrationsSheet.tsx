import { Pressable, StyleSheet, View } from "react-native";

import type { TrialRegistrationStatus } from "@/contract/java-enums";
import type { TrialRegistrationListItem } from "@/features/crm/api/crm.api";
import {
  TrialStatusLabel,
  TrialStatusValues,
} from "@/features/session-attendance/domain/supplementAttendanceAdapter";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { ThemedText } from "@/shared/ui/ThemedText";
import {
  AdminButton,
  AdminEmptyState,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors, radii } from "@/theme";

export function TrialRegistrationsSheet({
  visible,
  trials,
  canUpdate,
  canCreate,
  updatingId,
  onClose,
  onUpdateStatus,
  onOpenLead,
  onAddTrial,
}: {
  visible: boolean;
  trials: readonly TrialRegistrationListItem[];
  canUpdate: boolean;
  canCreate: boolean;
  updatingId?: string | null;
  onClose: () => void;
  onUpdateStatus: (
    item: TrialRegistrationListItem,
    status: TrialRegistrationStatus,
  ) => void;
  onOpenLead: (leadId: string) => void;
  onAddTrial: () => void;
}) {
  return (
    <BottomSheetWindow
      visible={visible}
      title={`Học viên tập thử (${trials.length})`}
      accessibilityLabel="Quản lý học viên tập thử"
      keyboardAware={false}
      onClose={onClose}
    >
      <View style={styles.container}>
        {trials.length === 0 ? (
          <AdminEmptyState message="Chưa có học viên tập thử nào trong buổi học này." />
        ) : (
          <View style={styles.list}>
            {trials.map((item) => {
              const isUpdating = updatingId === item.trialRegistrationId;
              return (
                <View key={item.trialRegistrationId} style={styles.card}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      onClose();
                      onOpenLead(item.leadId);
                    }}
                    style={styles.headerRow}
                  >
                    <View style={styles.nameWrap}>
                      <ThemedText type="subtitle" style={styles.nameText}>
                        {item.leadFullName}
                      </ThemedText>
                      {item.leadPhoneNumber ? (
                        <ThemedText type="bodySmall" style={styles.phoneText}>
                          {item.leadPhoneNumber}
                        </ThemedText>
                      ) : null}
                    </View>
                    <ThemedText type="caption" style={styles.detailLink}>
                      Xem hồ sơ
                    </ThemedText>
                  </Pressable>

                  {canUpdate ? (
                    <View style={styles.statusRow}>
                      {TrialStatusValues.map((status) => {
                        const selected = item.status === status;
                        return (
                          <Pressable
                            key={status}
                            accessibilityRole="button"
                            accessibilityState={{ selected }}
                            disabled={isUpdating}
                            onPress={() => onUpdateStatus(item, status)}
                            style={({ pressed }) => [
                              styles.statusChip,
                              selected && styles.statusChipSelected,
                              pressed && styles.pressed,
                            ]}
                          >
                            <ThemedText
                              type="caption"
                              style={[
                                styles.statusChipText,
                                selected && styles.statusChipTextSelected,
                              ]}
                            >
                              {TrialStatusLabel[status]}
                            </ThemedText>
                          </Pressable>
                        );
                      })}
                    </View>
                  ) : (
                    <ThemedText type="bodySmall" style={styles.phoneText}>
                      Trạng thái: {TrialStatusLabel[item.status] ?? item.status}
                    </ThemedText>
                  )}
                </View>
              );
            })}
          </View>
        )}

        {canCreate ? (
          <AdminButton
            label="Thêm học viên tập thử"
            onPress={() => {
              onClose();
              onAddTrial();
            }}
            style={styles.addButton}
          />
        ) : null}
      </View>
    </BottomSheetWindow>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
    paddingBottom: 12,
  },
  list: {
    gap: 12,
  },
  card: {
    padding: 14,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
    gap: 10,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  nameWrap: {
    flex: 1,
    gap: 2,
  },
  nameText: {
    color: Colors.light.text,
  },
  phoneText: {
    color: Colors.light.textSecondary,
    fontVariant: ["tabular-nums"],
  },
  detailLink: {
    color: Colors.light.primary,
    fontWeight: "600",
  },
  statusRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  statusChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.backgroundElement,
  },
  statusChipSelected: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  statusChipText: {
    color: Colors.light.textSecondary,
    fontWeight: "600",
  },
  statusChipTextSelected: {
    color: Colors.light.surface,
  },
  addButton: {
    borderRadius: radii.md,
    borderCurve: "continuous",
  },
  pressed: {
    opacity: 0.72,
  },
});
