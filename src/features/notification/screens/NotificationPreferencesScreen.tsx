import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useIsReadOnly } from "@/infrastructure/query/connectivity";
import { ScrollView, StyleSheet, Switch, View } from "react-native";
import { SkeletonList } from "@/shared/ui/skeleton";

import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import { Colors, effects, radii } from "@/theme";

import {
  notificationPolicyApi,
  type EffectiveUserPreferenceView,
} from "../api/notificationPolicyApi";

export default function NotificationPreferencesScreen() {
  const offline = useIsReadOnly();
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data: preferences = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["notification-preferences", "mine"],
    queryFn: () => notificationPolicyApi.listMyPreferences(),
  });

  const mutation = useMutation({
    mutationFn: ({
      group,
      enabled,
      pushEnabled,
    }: {
      group: string;
      enabled: boolean;
      pushEnabled: boolean;
    }) =>
      notificationPolicyApi.updateMyPreference(group, { enabled, pushEnabled }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["notification-preferences", "mine"],
      });
    },
    onError: () => {
      toast.show({
        message: "Không thể cập nhật cài đặt thông báo",
        variant: "error",
      });
    },
  });

  const toggleGroup = (
    item: EffectiveUserPreferenceView,
    nextEnabled: boolean,
    nextPush: boolean,
  ) => {
    if (item.mandatory) return;
    mutation.mutate({
      group: item.group,
      enabled: nextEnabled,
      pushEnabled: nextPush,
    });
  };

  return (
    <StackScreenLayout title="Cài đặt thông báo">
      <ScrollView contentContainerStyle={styles.container}>
        {isLoading ? (
          <SkeletonList count={5} gap={10} />
        ) : isError ? (
          <ThemedText onPress={() => void refetch()} style={styles.errorText}>
            Không tải được cài đặt. Chạm để thử lại.
          </ThemedText>
        ) : (
          preferences.map((item) => (
            <View key={item.group} style={styles.card}>
              <View style={styles.headerRow}>
                <View style={styles.titleCol}>
                  <ThemedText style={styles.groupTitle}>{item.labelVi}</ThemedText>
                  <ThemedText style={styles.groupHint}>
                    {item.mandatory
                      ? "Nhóm bắt buộc — không thể tắt"
                      : "Nhóm tùy chọn"}
                  </ThemedText>
                </View>
                <Switch
                  value={item.enabled}
                  disabled={item.mandatory || mutation.isPending || offline}
                  onValueChange={(val) => toggleGroup(item, val, item.pushEnabled)}
                  trackColor={{ true: Colors.light.primary }}
                />
              </View>
              <View style={styles.pushRow}>
                <ThemedText style={styles.pushLabel}>Nhận thông báo đẩy (Push)</ThemedText>
                <Switch
                  value={item.pushEnabled}
                  disabled={item.mandatory || !item.enabled || mutation.isPending || offline}
                  onValueChange={(val) => toggleGroup(item, item.enabled, val)}
                  trackColor={{ true: Colors.light.primary }}
                />
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 12,
  },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.md,
    padding: 16,
    gap: 12,
    ...effects.card,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  titleCol: {
    flex: 1,
    gap: 4,
  },
  groupTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.light.text,
  },
  groupHint: {
    fontSize: 12,
    color: Colors.light.textSecondary,
  },
  pushRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.light.backgroundSelected,
    paddingTop: 10,
  },
  pushLabel: {
    fontSize: 13,
    color: Colors.light.textSecondary,
  },
  errorText: {
    color: Colors.light.primary,
    textAlign: "center",
    marginTop: 24,
  },
});
