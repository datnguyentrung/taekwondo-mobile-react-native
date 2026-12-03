import { useEffect, useMemo, useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";

import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, radii } from "@/theme";

import type { BackendFaceCheckInContext } from "../types/faceScanner.types";

type EarlyLeaveReasonSheetProps = {
  visible: boolean;
  context: BackendFaceCheckInContext | null;
  pending?: boolean;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
};

export function EarlyLeaveReasonSheet({ visible, context, pending = false, onCancel, onConfirm }: EarlyLeaveReasonSheetProps) {
  const [reason, setReason] = useState("");
  useEffect(() => {
    if (visible) setReason("");
  }, [visible, context?.classSessionId]);
  const trimmedReason = reason.trim();
  const remaining = useMemo(() => 1000 - reason.length, [reason.length]);
  const valid = trimmedReason.length >= 1 && trimmedReason.length <= 1000;

  return (
    <BottomSheetWindow
      visible={visible}
      title="Xác nhận về sớm"
      accessibilityLabel="Nhập lý do về sớm"
      onClose={pending ? () => {} : onCancel}
      footer={<FloatingActionBar placement="sheet" actions={[{ key: "cancel", label: "Hủy", variant: "outline", onPress: onCancel, disabled: pending }, { key: "confirm-early-leave", label: "Xác nhận về sớm", variant: "primary", onPress: () => onConfirm(trimmedReason), disabled: !valid || pending, loading: pending, flex: 1.45 }]} />}
    >
      <View style={styles.content}>
        <ThemedText type="bodySmall" style={styles.description}>
          {context ? `${context.courseName} · ${context.startTime} – ${context.endTime}` : ""}
        </ThemedText>
        <ThemedText type="featureLabel" style={styles.label}>Lý do</ThemedText>
        <TextInput
          accessibilityLabel="Lý do về sớm"
          value={reason}
          onChangeText={(value) => setReason(value.slice(0, 1000))}
          editable={!pending}
          multiline
          maxLength={1000}
          placeholder="Nhập lý do về sớm"
          placeholderTextColor={Colors.light.textSecondary}
          style={styles.input}
          textAlignVertical="top"
        />
        <ThemedText type="caption" style={[styles.counter, remaining < 0 ? styles.counterInvalid : null]}>
          {reason.length}/1000 ký tự
        </ThemedText>
      </View>
    </BottomSheetWindow>
  );
}

const styles = StyleSheet.create({
  content: { gap: 10, paddingTop: 16, paddingBottom: 24 },
  description: { color: Colors.light.textSecondary, lineHeight: 20 },
  label: { color: Colors.light.text, fontSize: 14, fontWeight: "600", marginTop: 6 },
  input: { minHeight: 120, padding: 12, borderRadius: radii.md, borderWidth: 1, borderColor: Colors.light.divider, backgroundColor: Colors.light.background, color: Colors.light.text, fontSize: 15, lineHeight: 21 },
  counter: { color: Colors.light.textSecondary, alignSelf: "flex-end", fontVariant: ["tabular-nums"] },
  counterInvalid: { color: Colors.light.error },
});
