import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { getBranchLocationLabel } from "@/features/branch/constants/branch.constants";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import {
  activeEffect,
  Colors,
  fontFamilies,
  hexToRgba,
  radii,
} from "@/theme";
import type { MakeupOption } from "../api/leave-request.dto";

const WEEKDAY_NAMES = [
  "Chủ nhật",
  "Thứ hai",
  "Thứ ba",
  "Thứ tư",
  "Thứ năm",
  "Thứ sáu",
  "Thứ bảy",
] as const;

function formatDateHeading(isoDate: string): string {
  const parts = isoDate.slice(0, 10).split("-");
  if (parts.length !== 3) return isoDate;
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  const weekday = WEEKDAY_NAMES[date.getDay()] ?? "";
  return `${weekday}, ${parts[2]}/${parts[1]}/${parts[0]}`;
}

function formatTimeShort(time: string): string {
  const parts = time.split(":");
  return parts.length >= 2 ? `${parts[0]}:${parts[1]}` : time;
}

export function MakeupSessionPickerSheet({
  visible,
  trainingPlanLabel,
  leaveSessionType,
  options,
  selectedSessionId,
  loading = false,
  onClose,
  onConfirm,
}: {
  visible: boolean;
  trainingPlanLabel: string;
  leaveSessionType?: string;
  options: MakeupOption[];
  selectedSessionId?: string;
  loading?: boolean;
  onClose: () => void;
  onConfirm: (option: MakeupOption) => void;
}) {
  const [draftId, setDraftId] = useState<string | undefined>(selectedSessionId);

  useEffect(() => {
    if (visible) {
      setDraftId(selectedSessionId ?? options[0]?.classSessionId);
    }
  }, [visible, selectedSessionId, options]);

  const groupedByDate = useMemo(() => {
    const map = new Map<string, MakeupOption[]>();
    for (const option of options) {
      const list = map.get(option.sessionDate) ?? [];
      list.push(option);
      map.set(option.sessionDate, list);
    }
    return Array.from(map.entries());
  }, [options]);

  const selectedOption = useMemo(
    () => options.find((o) => o.classSessionId === draftId),
    [options, draftId],
  );

  const renderOptionCard = (option: MakeupOption) => {
    const selected = option.classSessionId === draftId;
    return (
      <Pressable
        key={option.classSessionId}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
        accessibilityLabel={`${option.courseName}, ${formatDateHeading(option.sessionDate)}, ${formatTimeShort(option.startTime)} đến ${formatTimeShort(option.endTime)}`}
        onPress={() => setDraftId(option.classSessionId)}
        style={({ pressed }) => [
          styles.optionCard,
          selected ? styles.optionCardSelected : null,
          activeEffect(pressed, "pressedScale"),
        ]}
      >
        <View style={[styles.timeBadge, selected ? styles.timeBadgeSelected : null]}>
          <ThemedText
            style={[styles.timeStart, selected ? styles.timeStartSelected : null]}
          >
            {formatTimeShort(option.startTime)}
          </ThemedText>
          <ThemedText
            style={[styles.timeEnd, selected ? styles.timeEndSelected : null]}
          >
            {formatTimeShort(option.endTime)}
          </ThemedText>
        </View>

        <View style={styles.optionInfo}>
          <ThemedText type="title" numberOfLines={1} style={styles.blackText}>
            {option.courseName}
          </ThemedText>
          <ThemedText type="bodySmall" numberOfLines={1} style={styles.secondaryText}>
            {getBranchLocationLabel(option.locationName)}
          </ThemedText>
          <ThemedText type="bodySmall" style={styles.secondaryText}>
            {option.sessionType === "REQUIRED" ? "Buổi bắt buộc" : "Buổi tiêu chuẩn"} · còn {option.remainingCapacity} chỗ
          </ThemedText>
        </View>

        <View style={[styles.radioOuter, selected ? styles.radioOuterSelected : null]}>
          {selected ? <View style={styles.radioInner} /> : null}
        </View>
      </Pressable>
    );
  };

  return (
    <BottomSheetWindow
      visible={visible}
      title="Chọn lịch tập bù"
      keyboardAware={false}
      onClose={onClose}
      footer={
        <FloatingActionBar
          placement="sheet"
          actions={[
            {
              key: "confirm-makeup",
              label: "Xác nhận lịch tập bù",
              variant: "primary",
              disabled: !selectedOption,
              onPress: () => {
                if (selectedOption) onConfirm(selectedOption);
              },
            },
          ]}
        />
      }
    >
      <View style={styles.sheetBody}>
        <View style={styles.contextBanner}>
          <ThemedText type="title" style={styles.blackText}>
            {trainingPlanLabel}
          </ThemedText>
          <ThemedText type="bodySmall" style={styles.secondaryText}>
            {leaveSessionType === "REQUIRED"
              ? "Hiển thị các lịch bắt buộc và tiêu chuẩn phù hợp."
              : "Chỉ hiển thị các lịch tiêu chuẩn phù hợp."}
          </ThemedText>
        </View>

        {loading ? (
          <ThemedText type="bodySmall" style={styles.centerHint}>
            Đang tải danh sách buổi tập bù...
          </ThemedText>
        ) : options.length === 0 ? (
          <View style={styles.emptyBox}>
            <ThemedText type="bodySmall" style={styles.centerHint}>
              Hiện chưa có buổi phù hợp để tập bù trong gói học này.
            </ThemedText>
          </View>
        ) : (
          <View style={styles.groupList}>
            {groupedByDate.map(([dateStr, items]) => (
              <View key={dateStr} style={styles.dateGroup}>
                <ThemedText type="bodySmall" style={styles.dateHeading}>
                  {formatDateHeading(dateStr)}
                </ThemedText>
                {items.map(renderOptionCard)}
              </View>
            ))}
          </View>
        )}

        <ThemedText type="bodySmall" style={styles.footerHint}>
          Chỉ được chọn 01 buổi tập bù
        </ThemedText>
      </View>
    </BottomSheetWindow>
  );
}

const styles = StyleSheet.create({
  sheetBody: {
    paddingTop: 8,
    paddingBottom: 20,
    gap: 12,
  },
  contextBanner: {
    borderRadius: radii.md,
    borderCurve: "continuous",
    backgroundColor: Colors.light.backgroundElement,
    padding: 14,
    gap: 2,
  },
  groupList: {
    gap: 14,
  },
  dateGroup: {
    gap: 8,
  },
  dateHeading: {
    fontFamily: fontFamilies.robotoMedium,
    color: Colors.light.textSecondary,
  },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: radii.md,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
  },
  optionCardSelected: {
    borderWidth: 1.5,
    borderColor: Colors.light.primary,
  },
  timeBadge: {
    width: 60,
    height: 56,
    borderRadius: radii.md,
    borderCurve: "continuous",
    backgroundColor: Colors.light.backgroundElement,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  timeBadgeSelected: {
    backgroundColor: hexToRgba(Colors.light.primary, 0.1),
  },
  timeStart: {
    fontFamily: fontFamilies.robotoSemiBold,
    fontSize: 15,
    color: Colors.light.text,
    fontVariant: ["tabular-nums"],
  },
  timeStartSelected: {
    color: Colors.light.primaryPressed,
  },
  timeEnd: {
    fontSize: 13,
    color: Colors.light.textSecondary,
    fontVariant: ["tabular-nums"],
  },
  timeEndSelected: {
    color: Colors.light.primaryPressed,
  },
  optionInfo: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: Colors.light.divider,
    alignItems: "center",
    justifyContent: "center",
  },
  radioOuterSelected: {
    borderColor: Colors.light.primary,
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: radii.pill,
    backgroundColor: Colors.light.primary,
  },
  emptyBox: {
    paddingVertical: 20,
  },
  centerHint: {
    textAlign: "center",
    color: Colors.light.textSecondary,
  },
  footerHint: {
    textAlign: "center",
    color: Colors.light.textSecondary,
    paddingTop: 4,
  },
  blackText: {
    color: Colors.light.text,
  },
  secondaryText: {
    color: Colors.light.textSecondary,
  },
});
