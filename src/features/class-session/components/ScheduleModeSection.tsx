import { useEffect, useMemo, useState } from "react";
import { Keyboard, Pressable, StyleSheet, View } from "react-native";
import { ChevronRight, Clock } from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { DatePickerSheet } from "@/shared/ui/DatePickerSheet";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { TimePickerSheet } from "@/shared/ui/TimePickerSheet";
import {
  AdminCard,
  AdminInfoBanner,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors, activeEffect, hexToRgba, radii } from "@/theme";

import type { SessionScheduleOption } from "../api/class-session.dto";
import {
  computeDurationMinutes,
  formatWeekdayLabel,
  getIsoWeekday,
  toHm,
  type ScheduleMode,
} from "../domain/classSessionCreateValidation";

type ScheduleModeSectionProps = {
  disabled: boolean;
  mode: ScheduleMode;
  schedules: SessionScheduleOption[];
  selectedScheduleId: string | null;
  sessionDate: string;
  startTime: string;
  endTime: string;
  dateError?: string;
  timeError?: string;
  onChangeMode: (next: ScheduleMode) => void;
  onSelectSchedule: (schedule: SessionScheduleOption) => void;
  onChangeDate: (ymd: string) => void;
  onChangeStartTime: (hm: string) => void;
  onChangeEndTime: (hm: string) => void;
};

function parseDateParts(ymd: string): {
  monthLabel: string;
  dayNum: string;
  weekdayLabel: string;
  fullDateLabel: string;
  compactDateLabel: string;
} {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd.trim());
  const iso = getIsoWeekday(ymd);
  const weekdayLabel = formatWeekdayLabel(iso);
  const shortDay = iso === 7 ? "CN" : iso ? `T${iso + 1}` : "";
  if (!match) {
    return {
      monthLabel: "THG --",
      dayNum: "--",
      weekdayLabel: "Chọn ngày",
      fullDateLabel: "Chưa chọn ngày",
      compactDateLabel: "Chọn ngày",
    };
  }
  const [, y, m, d] = match;
  return {
    monthLabel: `THG ${Number(m)}`,
    dayNum: String(Number(d)).padStart(2, "0"),
    weekdayLabel,
    fullDateLabel: `${Number(d)} tháng ${Number(m)}, ${y}`,
    compactDateLabel: `${shortDay}, ${d}/${m}/${y}`,
  };
}

export function ScheduleModeSection({
  disabled,
  mode,
  schedules,
  selectedScheduleId,
  sessionDate,
  startTime,
  endTime,
  dateError,
  timeError,
  onChangeMode,
  onSelectSchedule,
  onChangeDate,
  onChangeStartTime,
  onChangeEndTime,
}: ScheduleModeSectionProps) {
  const [dateOpen, setDateOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [timePicker, setTimePicker] = useState<"start" | "end" | null>(null);
  const [draftChoice, setDraftChoice] = useState<string>(
    mode === "custom" ? "custom" : (selectedScheduleId ?? "custom"),
  );

  useEffect(() => {
    if (sheetOpen) {
      setDraftChoice(
        mode === "custom" ? "custom" : (selectedScheduleId ?? "custom"),
      );
    }
  }, [mode, selectedScheduleId, sheetOpen]);

  const sortedSchedules = useMemo(
    () =>
      [...schedules].sort((a, b) => {
        const dayDiff = (a.weekday ?? 99) - (b.weekday ?? 99);
        if (dayDiff !== 0) return dayDiff;
        return (a.startTime ?? "").localeCompare(b.startTime ?? "");
      }),
    [schedules],
  );

  const openScheduleSheet = () => {
    Keyboard.dismiss();
    setSheetOpen(true);
  };

  const duration = computeDurationMinutes(startTime, endTime);
  const isPreset = mode === "preset";
  const selectedSchedule = schedules.find(
    (s) => s.courseScheduleId === selectedScheduleId,
  );
  const dateParts = parseDateParts(sessionDate);

  const handleConfirmSheet = () => {
    if (draftChoice === "custom") {
      onChangeMode("custom");
    } else {
      const picked = schedules.find((s) => s.courseScheduleId === draftChoice);
      if (picked) {
        if (mode !== "preset") onChangeMode("preset");
        onSelectSchedule(picked);
      }
    }
    setSheetOpen(false);
  };

  return (
    <View style={[styles.section, disabled && styles.disabled]}>
      <ThemedText
        type="caption"
        themeColor="textSecondary"
        style={styles.sectionLabel}
      >
        THỜI GIAN
      </ThemedText>

      <AdminCard style={styles.card}>
        {isPreset ? (
          <>
            <Pressable
              disabled={disabled}
              onPress={openScheduleSheet}
              style={({ pressed }) => [
                styles.dateHeroRow,
                !disabled && activeEffect(pressed, "pressedHighlight"),
              ]}
            >
              <View style={styles.dateBadge}>
                <ThemedText type="caption" style={styles.dateBadgeMonth}>
                  {dateParts.monthLabel}
                </ThemedText>
                <ThemedText type="title" style={styles.dateBadgeDay}>
                  {dateParts.dayNum}
                </ThemedText>
              </View>
              <View style={styles.dateHeroCopy}>
                <ThemedText type="subtitle">
                  {dateParts.weekdayLabel}
                </ThemedText>
                <ThemedText type="bodySmall" themeColor="textSecondary">
                  {dateParts.fullDateLabel}
                </ThemedText>
              </View>
              <AppIcon
                icon={<ChevronRight />}
                size={18}
                color={Colors.light.icon}
              />
            </Pressable>

            <View style={styles.divider} />

            <View style={styles.presetTimeRow}>
              <View style={styles.presetTimeCol}>
                <ThemedText type="caption" themeColor="textSecondary">
                  Bắt đầu
                </ThemedText>
                <ThemedText type="title" style={styles.timeDisplay}>
                  {toHm(startTime) || "--:--"}
                </ThemedText>
              </View>
              <ThemedText type="subtitle" themeColor="textSecondary">
                →
              </ThemedText>
              <View style={styles.presetTimeCol}>
                <ThemedText type="caption" themeColor="textSecondary">
                  Kết thúc
                </ThemedText>
                <ThemedText type="title" style={styles.timeDisplay}>
                  {toHm(endTime) || "--:--"}
                </ThemedText>
              </View>
              {duration ? (
                <ThemedText
                  type="bodySmall"
                  themeColor="textSecondary"
                  style={styles.durationText}
                >
                  {duration} phút
                </ThemedText>
              ) : null}
            </View>
          </>
        ) : (
          <>
            <Pressable
              disabled={disabled}
              onPress={() => setDateOpen(true)}
              style={styles.customDateRow}
            >
              <ThemedText type="body">Ngày tập</ThemedText>
              <View style={styles.customDateRight}>
                <ThemedText type="body" style={styles.boldValue}>
                  {dateParts.compactDateLabel}
                </ThemedText>
                <AppIcon
                  icon={<ChevronRight />}
                  size={16}
                  color={Colors.light.icon}
                />
              </View>
            </Pressable>

            <View style={styles.divider} />

            <View style={styles.timeRow}>
              <Pressable
                disabled={disabled}
                onPress={() => setTimePicker("start")}
                style={styles.timeBox}
              >
                <ThemedText type="caption" themeColor="textSecondary">
                  Bắt đầu
                </ThemedText>
                <View style={styles.timeValueRow}>
                  <ThemedText type="title" style={styles.timeDisplay}>
                    {toHm(startTime) || "--:--"}
                  </ThemedText>
                  <AppIcon
                    icon={<Clock />}
                    size={18}
                    color={Colors.light.textSecondary}
                  />
                </View>
              </Pressable>

              <Pressable
                disabled={disabled}
                onPress={() => setTimePicker("end")}
                style={styles.timeBox}
              >
                <ThemedText type="caption" themeColor="textSecondary">
                  Kết thúc
                </ThemedText>
                <View style={styles.timeValueRow}>
                  <ThemedText type="title" style={styles.timeDisplay}>
                    {toHm(endTime) || "--:--"}
                  </ThemedText>
                  <AppIcon
                    icon={<Clock />}
                    size={18}
                    color={Colors.light.textSecondary}
                  />
                </View>
              </Pressable>
            </View>

            <View style={styles.footerRow}>
              <ThemedText type="bodySmall" themeColor="textSecondary">
                Lịch tùy chỉnh{duration ? ` · ${duration} phút` : ""}
              </ThemedText>
              {schedules.length > 0 ? (
                <Pressable
                  disabled={disabled}
                  onPress={openScheduleSheet}
                >
                  <ThemedText type="bodySmall" style={styles.redAction}>
                    Chọn lịch có sẵn
                  </ThemedText>
                </Pressable>
              ) : null}
            </View>
          </>
        )}

        {dateError ? (
          <ThemedText type="caption" style={styles.errorText}>
            {dateError}
          </ThemedText>
        ) : null}
        {timeError ? (
          <ThemedText type="caption" style={styles.errorText}>
            {timeError}
          </ThemedText>
        ) : null}
      </AdminCard>

      <BottomSheetWindow
        visible={sheetOpen}
        title="Chọn lịch học"
        onClose={() => setSheetOpen(false)}
        footer={
          <FloatingActionBar
            placement="sheet"
            actions={[
              {
                key: "confirm",
                label: "Xác nhận",
                variant: "primary",
                onPress: handleConfirmSheet,
              },
            ]}
          />
        }
      >
        <View style={styles.sheetBody}>
          <ThemedText type="bodySmall" themeColor="textSecondary">
            {dateParts.weekdayLabel},{" "}
            {dateParts.compactDateLabel.replace(/^[^,]+,\s*/, "")}
          </ThemedText>
          <ThemedText
            type="caption"
            themeColor="textSecondary"
            style={styles.sectionLabel}
          >
            LỊCH HỌC CÓ SẴN
          </ThemedText>

          <Pressable
            onPress={() => setDraftChoice("custom")}
            style={[
              styles.radioCard,
              draftChoice === "custom" && styles.radioCardSelected,
            ]}
          >
            <View
              style={[
                styles.radioOuter,
                draftChoice === "custom" && styles.radioOuterSelected,
              ]}
            >
              {draftChoice === "custom" ? (
                <View style={styles.radioInner} />
              ) : null}
            </View>
            <View style={styles.radioCopy}>
              <ThemedText type="body" style={styles.boldValue}>
                Thiết lập giờ khác
              </ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                Tạo buổi tập ngoài lịch định kỳ
              </ThemedText>
            </View>
            <AppIcon
              icon={<ChevronRight />}
              size={16}
              color={Colors.light.icon}
            />
          </Pressable>

          <View style={styles.divider} />

          {sortedSchedules.length > 0 ? (
            sortedSchedules.map((s) => {
              const selected = draftChoice === s.courseScheduleId;
              const sDuration = computeDurationMinutes(
                s.startTime ?? "",
                s.endTime ?? "",
              );
              return (
                <Pressable
                  key={s.courseScheduleId}
                  onPress={() => setDraftChoice(s.courseScheduleId)}
                  style={[
                    styles.radioCard,
                    selected && styles.radioCardSelected,
                  ]}
                >
                  <View
                    style={[
                      styles.radioOuter,
                      selected && styles.radioOuterSelected,
                    ]}
                  >
                    {selected ? <View style={styles.radioInner} /> : null}
                  </View>
                  <View style={styles.radioCopy}>
                    <ThemedText type="subtitle" style={styles.boldValue}>
                      {formatWeekdayLabel(s.weekday)}
                    </ThemedText>
                    <ThemedText type="bodySmall" themeColor="textSecondary">
                      {toHm(s.startTime)} – {toHm(s.endTime)}
                      {sDuration ? ` · ${sDuration} phút` : ""}
                    </ThemedText>
                  </View>
                  {selected ? (
                    <ThemedText type="caption" style={styles.selectedTag}>
                      Đã chọn
                    </ThemedText>
                  ) : null}
                </Pressable>
              );
            })
          ) : (
            <AdminInfoBanner tone="info">
              Khóa học chưa có lịch định kỳ.
            </AdminInfoBanner>
          )}
        </View>
      </BottomSheetWindow>

      <DatePickerSheet
        visible={dateOpen}
        title="Chọn ngày tập"
        value={sessionDate}
        onConfirm={onChangeDate}
        onClose={() => setDateOpen(false)}
      />
      <TimePickerSheet
        visible={timePicker !== null}
        title={timePicker === "start" ? "Giờ bắt đầu" : "Giờ kết thúc"}
        value={timePicker === "start" ? toHm(startTime) : toHm(endTime)}
        onConfirm={(hm: string) => {
          if (timePicker === "start") onChangeStartTime(hm);
          else onChangeEndTime(hm);
        }}
        onClose={() => setTimePicker(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  disabled: { opacity: 0.45 },
  sectionLabel: { letterSpacing: 0.6, fontWeight: "700" },
  card: { gap: 12 },
  dateHeroRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: radii.md,
    padding: 6,
    margin: -6,
  },
  dateBadge: {
    width: 52,
    height: 52,
    borderRadius: radii.md,
    backgroundColor: hexToRgba(Colors.light.primary, 0.1),
    alignItems: "center",
    justifyContent: "center",
  },
  dateBadgeMonth: {
    color: Colors.light.primary,
    fontSize: 10,
    fontWeight: "700",
    lineHeight: 12,
  },
  dateBadgeDay: {
    color: Colors.light.primary,
    fontWeight: "700",
    lineHeight: 24,
  },
  dateHeroCopy: { flex: 1, gap: 2 },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
  },
  presetTimeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  presetTimeCol: { gap: 2 },
  timeDisplay: { fontWeight: "700" },
  durationText: { marginLeft: "auto" },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  redAction: { color: Colors.light.primary, fontWeight: "700" },
  customDateRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  customDateRight: { flexDirection: "row", alignItems: "center", gap: 6 },
  boldValue: { fontWeight: "700" },
  timeRow: { flexDirection: "row", gap: 12 },
  timeBox: {
    flex: 1,
    padding: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
    gap: 4,
  },
  timeValueRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sheetBody: { gap: 12, paddingTop: 12, paddingBottom: 24 },
  radioCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
  },
  radioCardSelected: {
    borderColor: Colors.light.primary,
    backgroundColor: hexToRgba(Colors.light.primary, 0.04),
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
  radioOuterSelected: { borderColor: Colors.light.primary },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: radii.pill,
    backgroundColor: Colors.light.primary,
  },
  radioCopy: { flex: 1, gap: 2 },
  selectedTag: { color: Colors.light.primary, fontWeight: "700" },
  errorText: { color: Colors.light.error },
});
