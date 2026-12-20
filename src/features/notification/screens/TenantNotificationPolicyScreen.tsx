import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Permission, useCan } from "@/features/authorization";
import { useIsReadOnly } from "@/infrastructure/query/connectivity";
import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  TextInput,
  View,
} from "react-native";
import { SkeletonList } from "@/shared/ui/skeleton";

import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import { Colors, effects, radii } from "@/theme";

import {
  notificationPolicyApi,
  type EffectiveTenantPolicyView,
} from "../api/notificationPolicyApi";

export default function TenantNotificationPolicyScreen() {
  const canRead = useCan(Permission.NOTIFICATION_READ);
  const canUpdate = useCan(Permission.NOTIFICATION_UPDATE);
  const offline = useIsReadOnly();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [editingParams, setEditingParams] = useState<Record<string, string>>({});

  const { data: policies = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["notification-policies", "tenant"],
    queryFn: () => notificationPolicyApi.listTenantPolicies(),
    enabled: canRead,
  });

  const updateMutation = useMutation({
    mutationFn: ({
      key,
      enabled,
      paramsJson,
    }: {
      key: string;
      enabled: boolean;
      paramsJson?: string;
    }) => notificationPolicyApi.updateTenantPolicy(key, { enabled, paramsJson }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["notification-policies", "tenant"],
      });
      toast.show({ message: "Đã lưu cấu hình", variant: "success" });
    },
    onError: () => {
      toast.show({ message: "Không thể cập nhật cấu hình", variant: "error" });
    },
  });

  const resetMutation = useMutation({
    mutationFn: (key: string) => notificationPolicyApi.resetTenantPolicy(key),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["notification-policies", "tenant"],
      });
      toast.show({ message: "Đã khôi phục mặc định", variant: "success" });
    },
  });

  const filtered = policies.filter((p) =>
    p.notificationKey.toLowerCase().includes(search.trim().toLowerCase()),
  );

  const handleSaveParams = (item: EffectiveTenantPolicyView) => {
    const raw = editingParams[item.notificationKey] ?? item.paramsJson ?? "{}";
    try {
      JSON.parse(raw);
    } catch {
      toast.show({ message: "JSON tham số không hợp lệ", variant: "error" });
      return;
    }
    updateMutation.mutate({
      key: item.notificationKey,
      enabled: item.enabled,
      paramsJson: raw,
    });
  };

  if (!canRead) {
    return (
      <StackScreenLayout title="Cấu hình thông báo">
        <View style={styles.container}>
          <ThemedText style={styles.errorText}>
            Bạn không có quyền truy cập cấu hình thông báo.
          </ThemedText>
        </View>
      </StackScreenLayout>
    );
  }

  return (
    <StackScreenLayout title="Cấu hình thông báo">
      <ScrollView contentContainerStyle={styles.container}>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Tìm theo mã thông báo..."
          style={styles.searchInput}
          placeholderTextColor={Colors.light.textSecondary}
        />

        {isLoading ? (
          <SkeletonList count={5} gap={10} />
        ) : isError ? (
          <ThemedText onPress={() => void refetch()} style={styles.errorText}>
            Không tải được danh sách cấu hình. Chạm để thử lại.
          </ThemedText>
        ) : (
          filtered.map((item) => (
            <View key={item.notificationKey} style={styles.card}>
              <View style={styles.row}>
                <View style={styles.titleCol}>
                  <ThemedText style={styles.keyText}>
                    {item.notificationKey}
                  </ThemedText>
                  <ThemedText style={styles.metaText}>
                    {item.mandatory ? "Bắt buộc" : "Tùy chỉnh"}
                    {item.overridden ? " · Đã ghi đè" : " · Mặc định"}
                  </ThemedText>
                </View>
                <Switch
                  value={item.enabled}
                  disabled={!canUpdate || item.mandatory || updateMutation.isPending || offline}
                  onValueChange={(val) =>
                    updateMutation.mutate({
                      key: item.notificationKey,
                      enabled: val,
                      paramsJson: item.paramsJson,
                    })
                  }
                  trackColor={{ true: Colors.light.primary }}
                />
              </View>

              <TextInput
                editable={canUpdate && !offline}
                value={editingParams[item.notificationKey] ?? item.paramsJson}
                onChangeText={(text) =>
                  setEditingParams((prev) => ({
                    ...prev,
                    [item.notificationKey]: text,
                  }))
                }
                style={styles.paramsInput}
                placeholder="{}"
                multiline
              />

              {canUpdate ? (
                <View style={styles.actionsRow}>
                  <Pressable
                    disabled={offline}
                    onPress={() => handleSaveParams(item)}
                    style={styles.saveBtn}
                  >
                    <ThemedText style={styles.saveBtnText}>Lưu tham số</ThemedText>
                  </Pressable>
                  {item.overridden ? (
                    <Pressable
                      disabled={offline}
                      onPress={() => resetMutation.mutate(item.notificationKey)}
                      style={styles.resetBtn}
                    >
                      <ThemedText style={styles.resetBtnText}>Mặc định</ThemedText>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
            </View>
          ))
        )}
      </ScrollView>
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12 },
  searchInput: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.light.text,
    ...effects.card,
  },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.md,
    padding: 14,
    gap: 10,
    ...effects.card,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  titleCol: { flex: 1, gap: 2 },
  keyText: { fontSize: 14, fontWeight: "700", color: Colors.light.text },
  metaText: { fontSize: 12, color: Colors.light.textSecondary },
  paramsInput: {
    borderWidth: 1,
    borderColor: Colors.light.backgroundSelected,
    borderRadius: radii.sm,
    padding: 8,
    fontSize: 12,
    color: Colors.light.text,
  },
  actionsRow: { flexDirection: "row", gap: 10 },
  saveBtn: {
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.sm,
  },
  saveBtnText: { color: Colors.light.surface, fontSize: 12, fontWeight: "600" },
  resetBtn: {
    borderWidth: 1,
    borderColor: Colors.light.backgroundSelected,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.sm,
  },
  resetBtnText: { color: Colors.light.textSecondary, fontSize: 12 },
  errorText: { color: Colors.light.primary, textAlign: "center", marginTop: 24 },
});
