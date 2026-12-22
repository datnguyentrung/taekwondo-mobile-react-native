import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Lock } from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { ThemedText } from "@/shared/ui/ThemedText";
import {
  AdminListRow,
  AdminPickerField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors, radii } from "@/theme";

import type { AnnouncementTargetType } from "../api/announcement.dto";
import type { AnnouncementSelectedTarget } from "../domain/announcement.types";
import { TARGET_TYPE_LABELS, targetKey } from "../domain/announcementTargets";

type AnnouncementTargetSelectorProps = {
  types: readonly AnnouncementTargetType[];
  activeType: AnnouncementTargetType | null;
  targets: readonly AnnouncementSelectedTarget[];
  locked: boolean;
  onSelectType: (type: AnnouncementTargetType) => void;
  onOpenPicker: (type: AnnouncementTargetType) => void;
  onRemove: (target: AnnouncementSelectedTarget) => void;
};

/** Scope picker row + the currently selected target rows. */
export function AnnouncementTargetSelector({
  types,
  activeType,
  targets,
  locked,
  onSelectType,
  onOpenPicker,
  onRemove,
}: AnnouncementTargetSelectorProps) {
  const [scopeSheetOpen, setScopeSheetOpen] = useState(false);

  return (
    <View style={styles.wrap}>
      {locked ? null : (
        <AdminPickerField
          label="Phạm vi gửi"
          valueLabel={activeType ? TARGET_TYPE_LABELS[activeType] : ""}
          placeholder="Chọn phạm vi gửi"
          onPress={() => setScopeSheetOpen(true)}
        />
      )}

      {targets.length > 0 ? (
        <View style={styles.list}>
          {targets.map((target) => (
            <View key={targetKey(target)} style={styles.row}>
              <View style={styles.copy}>
                <ThemedText type="featureLabel" numberOfLines={2}>
                  {target.displayName}
                </ThemedText>
                <ThemedText type="bodySmall" themeColor="textSecondary">
                  {TARGET_TYPE_LABELS[target.type]}
                  {target.subtitle ? ` · ${target.subtitle}` : ""}
                </ThemedText>
              </View>
              {locked ? (
                <AppIcon
                  icon={<Lock />}
                  size={18}
                  color={Colors.light.textSecondary}
                />
              ) : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Bỏ chọn ${target.displayName}`}
                  hitSlop={8}
                  onPress={() => onRemove(target)}
                  style={styles.remove}
                >
                  <ThemedText type="featureLabel" style={styles.removeText}>
                    Bỏ
                  </ThemedText>
                </Pressable>
              )}
            </View>
          ))}
          {!locked && activeType && activeType !== "TENANT" ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => onOpenPicker(activeType)}
              style={styles.addMore}
            >
              <ThemedText type="featureLabel" style={styles.addMoreText}>
                Chọn thêm {TARGET_TYPE_LABELS[activeType].toLowerCase()}
              </ThemedText>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <ThemedText type="bodySmall" themeColor="textSecondary">
          Chưa chọn phạm vi gửi.
        </ThemedText>
      )}

      <BottomSheetWindow
        visible={scopeSheetOpen}
        title="Chọn phạm vi gửi"
        onClose={() => setScopeSheetOpen(false)}
      >
        <View style={styles.scopeList}>
          {types.map((type) => {
            const selected = activeType === type;
            return (
              <AdminListRow
                key={type}
                title={TARGET_TYPE_LABELS[type]}
                selected={selected}
                onPress={() => {
                  onSelectType(type);
                  if (type !== "TENANT") {
                    onOpenPicker(type);
                  }
                  setScopeSheetOpen(false);
                }}
              />
            );
          })}
        </View>
      </BottomSheetWindow>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  list: { gap: 8 },
  scopeList: { gap: 8, paddingTop: 8, paddingBottom: 16 },
  row: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radii.md,
    backgroundColor: Colors.light.primarySoft,
  },
  copy: { flex: 1, gap: 2 },
  remove: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  removeText: { color: Colors.light.primary },
  addMore: { minHeight: 44, justifyContent: "center" },
  addMoreText: { color: Colors.light.primary },
});
