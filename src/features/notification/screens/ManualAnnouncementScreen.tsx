import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  TextInput,
  View,
} from "react-native";

import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import { Colors, effects, radii } from "@/theme";

import { notificationPolicyApi } from "../api/notificationPolicyApi";

export default function ManualAnnouncementScreen() {
  const toast = useToast();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [urgent, setUrgent] = useState(false);
  const [roleCsv, setRoleCsv] = useState("");
  const [previewCount, setPreviewCount] = useState<number | null>(null);
  const [clientRequestId] = useState(
    () => `ann-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  );

  const buildPayload = () => {
    const roleCodes = roleCsv
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    return {
      title: title.trim(),
      body: body.trim(),
      urgent,
      clientRequestId,
      roleCodes: roleCodes.length > 0 ? roleCodes : undefined,
    };
  };

  const previewMutation = useMutation({
    mutationFn: () => notificationPolicyApi.previewAnnouncement(buildPayload()),
    onSuccess: (res) => setPreviewCount(res.recipientCount),
    onError: () =>
      toast.show({ message: "Không thể ước tính người nhận", variant: "error" }),
  });

  const sendMutation = useMutation({
    mutationFn: () => notificationPolicyApi.sendAnnouncement(buildPayload()),
    onSuccess: (res) => {
      toast.show({
        message: `Đã gửi thông báo tới ${res.recipientCount} người nhận`,
        variant: "success",
      });
      setTitle("");
      setBody("");
      setPreviewCount(null);
    },
    onError: () =>
      toast.show({ message: "Gửi thông báo thất bại", variant: "error" }),
  });

  const isValid = title.trim().length > 0 && body.trim().length > 0;

  return (
    <StackScreenLayout title="Gửi thông báo thủ công">
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}>
          <ThemedText style={styles.label}>Tiêu đề</ThemedText>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Nhập tiêu đề thông báo..."
            maxLength={150}
            style={styles.input}
          />

          <ThemedText style={styles.label}>Nội dung</ThemedText>
          <TextInput
            value={body}
            onChangeText={setBody}
            placeholder="Nhập nội dung thông báo..."
            maxLength={1000}
            multiline
            numberOfLines={4}
            style={[styles.input, styles.textArea]}
          />

          <ThemedText style={styles.label}>
            Vai trò nhận (để trống = toàn bộ trung tâm)
          </ThemedText>
          <TextInput
            value={roleCsv}
            onChangeText={setRoleCsv}
            placeholder="Ví dụ: STUDENT, COACH"
            style={styles.input}
          />

          <View style={styles.switchRow}>
            <ThemedText style={styles.label}>Thông báo khẩn cấp</ThemedText>
            <Switch
              value={urgent}
              onValueChange={setUrgent}
              trackColor={{ true: Colors.light.primary }}
            />
          </View>

          {previewCount !== null ? (
            <ThemedText style={styles.previewText}>
              Số người nhận dự kiến: {previewCount}
            </ThemedText>
          ) : null}

          <View style={styles.actionsRow}>
            <Pressable
              disabled={!isValid || previewMutation.isPending}
              onPress={() => previewMutation.mutate()}
              style={[styles.secondaryBtn, !isValid && styles.disabled]}
            >
              <ThemedText style={styles.secondaryBtnText}>Xem trước</ThemedText>
            </Pressable>
            <Pressable
              disabled={!isValid || sendMutation.isPending}
              onPress={() => sendMutation.mutate()}
              style={[styles.primaryBtn, (!isValid || sendMutation.isPending) && styles.disabled]}
            >
              {sendMutation.isPending ? (
                <ActivityIndicator color={Colors.light.surface} size="small" />
              ) : (
                <ThemedText style={styles.primaryBtnText}>Gửi ngay</ThemedText>
              )}
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.md,
    padding: 16,
    gap: 12,
    ...effects.card,
  },
  label: { fontSize: 13, fontWeight: "600", color: Colors.light.text },
  input: {
    borderWidth: 1,
    borderColor: Colors.light.backgroundSelected,
    borderRadius: radii.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.light.text,
  },
  textArea: { minHeight: 100, textAlignVertical: "top" },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  previewText: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.light.primary,
  },
  actionsRow: { flexDirection: "row", gap: 12, marginTop: 8 },
  secondaryBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.light.primary,
    borderRadius: radii.sm,
    paddingVertical: 12,
    alignItems: "center",
  },
  secondaryBtnText: { color: Colors.light.primary, fontWeight: "600" },
  primaryBtn: {
    flex: 1,
    backgroundColor: Colors.light.primary,
    borderRadius: radii.sm,
    paddingVertical: 12,
    alignItems: "center",
  },
  primaryBtnText: { color: Colors.light.surface, fontWeight: "600" },
  disabled: { opacity: 0.5 },
});
