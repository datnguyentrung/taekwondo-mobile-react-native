import { useState } from "react";
import { isAxiosError } from "axios";
import { useLocalSearchParams, useRouter, type Href } from "expo-router";
import { Pressable, StyleSheet, Switch, View } from "react-native";
import { DEVELOPMENT_FEATURE_GROUPS } from "../components/activities.constants";
import { useFeatureFlags, useUpdateFeatureFlag } from "../featureFlags";
import { useIsPlatformOwner } from "@/features/authorization";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AdminCard, AdminEmptyState, AdminSearchField } from "@/shared/ui/admin/AdministrationPrimitives";
import { AppIcon } from "@/shared/ui/AppIcon";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import { Colors, activeEffect, hexToRgba } from "@/theme";

export function DevelopmentFeaturesScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const isPlatformOwner = useIsPlatformOwner();
  const flags = useFeatureFlags();
  const update = useUpdateFeatureFlag();
  const toast = useToast();
  const [search, setSearch] = useState("");
  const action = DEVELOPMENT_FEATURE_GROUPS.flatMap((group) => group.actions).find((item) => item.id === id);
  const toggle = async (featureId: string, label: string, enabled: boolean) => {
    try {
      await update.mutateAsync({ id: featureId, enabled });
    } catch (error) {
      const reason = isAxiosError(error) && error.response?.status === 403
        ? "Bạn không có quyền thay đổi."
        : isAxiosError(error) && !error.response
          ? "Vui lòng kiểm tra kết nối mạng và thử lại."
          : "Máy chủ không lưu được thay đổi. Vui lòng thử lại.";
      toast.show({ message: `Không thể cập nhật ${label}. ${reason} Trạng thái đã được khôi phục.`, variant: "error" });
    }
  };
  const switchFor = (featureId: string, label: string) => {
    const pending = update.pendingUpdates.find((item) => item.id === featureId);
    return <Switch accessibilityLabel={`Bật hoặc tắt ${label}`} value={pending?.enabled ?? (flags.data?.[featureId] !== false)}
      accessibilityState={{ busy: Boolean(pending), disabled: !flags.data }}
      disabled={!flags.data} onValueChange={(value) => void toggle(featureId, label, value)}
      trackColor={{ false: "#C7C7C7", true: "#00C985" }} thumbColor="#FFFFFF" />
  };

  if (!isPlatformOwner) {
    return <StackScreenLayout title="Tính năng phát triển"><AdminEmptyState message="Bạn không có quyền truy cập." /></StackScreenLayout>;
  }
  return (
    <StackScreenLayout title={id ? "Chi tiết tính năng" : "Tính năng phát triển"} refreshEnabled={false}>
      <View style={styles.content}>
        {!flags.data ? (
          flags.isSyncing ? (
            <ThemedText type="bodySmall" style={{ padding: 12 }}>
              Đang tải trạng thái tính năng...
            </ThemedText>
          ) : (
            <Pressable accessibilityRole="button" onPress={flags.retry} style={{ padding: 12 }}>
              <ThemedText type="bodySmall">Không thể tải trạng thái tính năng. Nhấn để thử lại.</ThemedText>
            </Pressable>
          )
        ) : null}
        {id ? action ? (
          <AdminCard style={styles.detail}>
            <AppIcon icon={action.icon} size={56} color={Colors.light.primary} />
            <ThemedText type="heading">{action.label}</ThemedText>
            <ThemedText type="bodySmall" style={styles.description}>Quản lý trạng thái tính năng {action.label} trong mục Tính năng của ứng dụng.</ThemedText>
            <View style={styles.status}><ThemedText type="bodySmall">Tính năng đang hoạt động</ThemedText>{switchFor(action.id, action.label)}</View>
          </AdminCard>
        ) : <AdminEmptyState message="Không tìm thấy tính năng." /> : (
          <>
            <AdminSearchField value={search} onChangeText={setSearch} placeholder="Tìm tính năng" />
            {DEVELOPMENT_FEATURE_GROUPS.map((group) => {
              const actions = group.actions.filter((item) => item.label.toLocaleLowerCase("vi-VN").includes(search.trim().toLocaleLowerCase("vi-VN")));
              if (!actions.length) return null;
              return <View key={group.title} style={styles.group}>
                <View style={styles.groupHeader}>
                  <View style={styles.groupBar} />
                  <ThemedText type="title">{group.title}</ThemedText>
                </View>
                <AdminCard style={styles.card}>
                  {actions.map((item, idx) => (
                    <Pressable
                      key={item.id}
                      accessibilityRole="button"
                      onPress={() => router.push(`/account/development-features/${item.id}` as Href)}
                      style={({ pressed }) => [
                        styles.row,
                        idx < actions.length - 1 ? styles.rowBorder : null,
                        activeEffect(pressed, "pressedHighlight"),
                      ]}
                    >
                      <View style={styles.iconBox}>
                        <AppIcon icon={item.icon} size={20} color={Colors.light.primary} />
                      </View>
                      <ThemedText type="featureLabel" style={styles.rowLabel}>
                        {item.label}
                      </ThemedText>
                      {switchFor(item.id, item.label)}
                    </Pressable>
                  ))}
                </AdminCard>
              </View>;
            })}
            {search.trim() && !DEVELOPMENT_FEATURE_GROUPS.some((group) => group.actions.some((item) => item.label.toLocaleLowerCase("vi-VN").includes(search.trim().toLocaleLowerCase("vi-VN")))) ? <AdminEmptyState message="Không tìm thấy tính năng." /> : null}
          </>
        )}
      </View>
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 16 },
  group: { gap: 10 },
  groupHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  groupBar: { width: 3, height: 16, borderRadius: 2, backgroundColor: Colors.light.primary },
  card: { paddingVertical: 4, paddingHorizontal: 14 },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 12, gap: 12 },
  rowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.light.divider },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: hexToRgba(Colors.light.primary, 0.08),
  },
  rowLabel: { flex: 1 },
  detail: { alignItems: "center", gap: 16 },
  description: { color: Colors.light.textSecondary, textAlign: "center" },
  status: { alignSelf: "stretch", flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
});
