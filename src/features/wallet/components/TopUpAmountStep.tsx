import { type ComponentRef, useRef } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { Wallet, X } from "reicon-react-native";

import { SurfaceCard } from "@/features/student-commerce/components/StudentCommercePrimitives";
import type { StudentSummaryView } from "@/features/student-commerce/types";
import { AppIcon } from "@/shared/ui/AppIcon";
import { StatusBadge } from "@/shared/ui/StatusBadge";
import { ThemedText } from "@/shared/ui/ThemedText";
import { UserAvatar } from "@/shared/ui/UserAvatar";
import { formatNumberWithCommas, formatVnd } from "@/shared/utils/currency";
import { activeEffect, colorPrimitives, Colors, radii, typography } from "@/theme";

type TopUpAmountStepProps = {
  student: StudentSummaryView;
  isActiveStudent: boolean;
  balance: number;
  amountInput: string;
  amount: number;
  amountInWords: string;
  isAmountFocused: boolean;
  note: string;
  onAmountChange: (value: string) => void;
  onAmountFocusChange: (focused: boolean) => void;
  onClearAmount: () => void;
  onNoteChange: (value: string) => void;
};

function formatBirthDate(value?: string | null): string {
  if (!value) return "Chưa cập nhật ngày sinh";
  const [year, month, day] = value.slice(0, 10).split("-");
  return year && month && day ? `${day}/${month}/${year}` : value;
}

export function TopUpAmountStep({
  student,
  isActiveStudent,
  balance,
  amountInput,
  amount,
  amountInWords,
  isAmountFocused,
  note,
  onAmountChange,
  onAmountFocusChange,
  onClearAmount,
  onNoteChange,
}: TopUpAmountStepProps) {
  const amountInputRef = useRef<ComponentRef<typeof TextInput>>(null);

  return (
    <>
      <SurfaceCard style={styles.heroCard}>
        <View style={styles.studentRow}>
          <UserAvatar
            name={student.fullName}
            imageUrl={student.faceImagePath}
            gender={student.gender}
            size={48}
          />
          <View style={styles.studentInfo}>
            <ThemedText type="title" numberOfLines={1} style={styles.blackText}>
              {student.fullName}
            </ThemedText>
            <ThemedText type="bodySmall" numberOfLines={1} style={styles.secondaryText}>
              {formatBirthDate(student.birthDate)} · {student.beltLabel}
            </ThemedText>
          </View>
          <StatusBadge
            label={student.statusLabel}
            tone={isActiveStudent ? "success" : "neutral"}
            showDot={isActiveStudent}
          />
        </View>
        <View style={styles.cardDivider} />
        <View style={styles.balanceRow}>
          <View style={styles.balanceLabelRow}>
            <AppIcon icon={<Wallet />} size={20} color={Colors.light.textSecondary} />
            <ThemedText type="bodySmall" style={styles.secondaryText}>
              Số dư hiện tại
            </ThemedText>
          </View>
          <ThemedText type="heading" selectable style={[styles.blackText, styles.tabularNums]}>
            {formatVnd(balance)}
          </ThemedText>
        </View>
      </SurfaceCard>

      <SurfaceCard style={styles.formCard}>
        <View style={styles.fieldGroup}>
          <ThemedText type="action" style={styles.blackText}>
            Số tiền <ThemedText type="action" style={styles.requiredMark}>*</ThemedText>
          </ThemedText>
          <Pressable
            onPress={() => amountInputRef.current?.focus()}
            style={[
              styles.amountInputWrap,
              isAmountFocused ? styles.inputWrapFocused : null,
            ]}
          >
            <View style={styles.amountCenterGroup}>
              <View style={styles.amountInputSizer}>
                <ThemedText
                  numberOfLines={1}
                  style={[styles.amountInputMeasure, !amountInput ? styles.amountPlaceholder : null]}
                >
                  {formatNumberWithCommas(amountInput) || "0"}
                </ThemedText>
                <TextInput
                  ref={amountInputRef}
                  value={formatNumberWithCommas(amountInput)}
                  placeholder="0"
                  placeholderTextColor={Colors.light.divider}
                  keyboardType="number-pad"
                  selectionColor={Colors.light.primary}
                  scrollEnabled={false}
                  onFocus={() => onAmountFocusChange(true)}
                  onBlur={() => onAmountFocusChange(false)}
                  onChangeText={onAmountChange}
                  style={styles.amountInput}
                />
              </View>
              <ThemedText type="action" style={styles.blackText}>
                VND
              </ThemedText>
            </View>
            {amount > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Xóa số tiền"
                hitSlop={10}
                onPress={() => {
                  onClearAmount();
                  amountInputRef.current?.focus();
                }}
                style={({ pressed }) => [
                  styles.clearButton,
                  activeEffect(pressed, "pressedScale"),
                ]}
              >
                <AppIcon icon={<X />} size={13} color={Colors.light.surface} />
              </Pressable>
            ) : null}
          </Pressable>
          {amountInWords ? (
            <ThemedText type="bodySmall" style={styles.secondaryText}>
              {amountInWords}
            </ThemedText>
          ) : null}
        </View>

        <View style={styles.fieldGroup}>
          <ThemedText type="action" style={styles.blackText}>
            Nội dung chuyển tiền
          </ThemedText>
          <View style={styles.noteInputWrap}>
            <TextInput
              value={note}
              placeholder="Ví dụ: PH chuyển khoản qua Zalo"
              placeholderTextColor={Colors.light.textSecondary}
              maxLength={500}
              returnKeyType="done"
              onChangeText={onNoteChange}
              style={styles.noteInput}
            />
            {note.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Xóa nội dung chuyển tiền"
                hitSlop={10}
                onPress={() => onNoteChange("")}
                style={({ pressed }) => [
                  styles.clearButton,
                  activeEffect(pressed, "pressedScale"),
                ]}
              >
                <AppIcon icon={<X />} size={13} color={Colors.light.surface} />
              </Pressable>
            ) : null}
          </View>
        </View>
      </SurfaceCard>
    </>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    borderRadius: radii.lg,
    borderCurve: "continuous",
    padding: 14,
    gap: 10,
  },
  studentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  studentInfo: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  cardDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
  },
  balanceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  balanceLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  formCard: {
    borderRadius: radii.lg,
    borderCurve: "continuous",
    padding: 14,
    gap: 12,
  },
  fieldGroup: {
    gap: 6,
  },
  requiredMark: {
    color: Colors.light.primary,
  },
  amountInputWrap: {
    position: "relative",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 58,
    paddingHorizontal: 44,
    borderWidth: 1.5,
    borderColor: Colors.light.divider,
    borderRadius: radii.md,
    borderCurve: "continuous",
    backgroundColor: Colors.light.surface,
  },
  inputWrapFocused: {
    borderColor: Colors.light.primary,
  },
  amountCenterGroup: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "center",
    gap: 6,
    maxWidth: "100%",
  },
  amountInputSizer: {
    position: "relative",
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 6,
  },
  amountInputMeasure: {
    ...typography.amountDisplay,
    fontVariant: ["tabular-nums"],
    opacity: 0,
  },
  amountPlaceholder: {
    color: Colors.light.divider,
  },
  amountInput: {
    ...typography.amountDisplay,
    ...StyleSheet.absoluteFill,
    textAlign: "center",
    color: Colors.light.primaryPressed,
    fontVariant: ["tabular-nums"],
    paddingVertical: 0,
    paddingHorizontal: 6,
  },
  clearButton: {
    position: "absolute",
    right: 12,
    width: 24,
    height: 24,
    borderRadius: radii.pill,
    backgroundColor: colorPrimitives.neutral[200],
    alignItems: "center",
    justifyContent: "center",
  },
  noteInputWrap: {
    position: "relative",
    flexDirection: "row",
    alignItems: "center",
    minHeight: 48,
    paddingLeft: 14,
    paddingRight: 42,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    borderRadius: radii.md,
    borderCurve: "continuous",
    backgroundColor: Colors.light.surface,
  },
  noteInput: {
    ...typography.bodySmall,
    flex: 1,
    color: Colors.light.text,
    paddingVertical: 10,
  },
  tabularNums: {
    fontVariant: ["tabular-nums"],
  },
  secondaryText: {
    color: Colors.light.textSecondary,
  },
  blackText: {
    color: Colors.light.text,
  },
});
