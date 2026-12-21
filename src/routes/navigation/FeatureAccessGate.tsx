import { ThemedText } from '@/shared/ui/ThemedText';
import { useEffect, useRef, type PropsWithChildren } from "react";
import { ActivityIndicator, StyleSheet, View, Pressable } from "react-native";
import { useGlobalSearchParams, usePathname, useRouter } from "expo-router";
import { featureForPath } from "@/features/activities/domain/featureRoutes";
import { useFeatureFlagState } from "@/features/activities";
import { useAuthStatus } from "@/features/authentication";
import { useToast } from "@/shared/ui/Toast";
import { showComingSoon } from "@/shared/utils/comingSoon";
import { Colors } from "@/theme";

export function FeatureAccessGate({ children }: PropsWithChildren) {
  const pathname = usePathname();
  const { personType } = useGlobalSearchParams<{ personType?: string }>();
  const feature = featureForPath(pathname, personType);
  const status = useAuthStatus();
  const routeKey = `${pathname}?personType=${personType ?? ""}`;
  const { status: featureStatus, isSyncing, retry } = useFeatureFlagState(feature);
  const redirected = useRef<string | null>(null);
  const router = useRouter();
  const toast = useToast();
  const showToast = toast.show;

  useEffect(() => {
    if (featureStatus !== 'DISABLED') { redirected.current = null; return; }
    if (!feature || status !== 'authenticated' || redirected.current === routeKey) return;
    redirected.current = routeKey;
    router.replace('/activities');
    showComingSoon({ show: showToast });
  }, [featureStatus, feature, routeKey, router, showToast, status]);

  const blocked = Boolean(feature && status === 'authenticated' && featureStatus !== 'ENABLED');
  return <View style={styles.root}>
    <View style={[styles.root, blocked && styles.hidden]} pointerEvents={blocked ? "none" : "auto"}
      accessibilityElementsHidden={blocked} importantForAccessibility={blocked ? "no-hide-descendants" : "auto"}>{children}</View>
    {blocked ? <View style={styles.loading} accessibilityLabel="Đang kiểm tra trạng thái tính năng">
      {isSyncing ? (
        <>
          <ActivityIndicator color={Colors.light.primary} />
          <ThemedText type="bodySmall">Đang kiểm tra trạng thái tính năng.</ThemedText>
        </>
      ) : featureStatus === 'UNKNOWN' ? (
        <>
          <ThemedText type="bodySmall">Chưa thể xác nhận trạng thái tính năng.</ThemedText>
          <Pressable accessibilityRole="button" accessibilityLabel="Thử đồng bộ lại trạng thái tính năng"
            onPress={retry} style={({ pressed }) => ({ padding: 12, opacity: pressed ? 0.7 : 1 })}>
            <ThemedText type="bodySmall">Thử lại</ThemedText>
          </Pressable>
        </>
      ) : (
        <ActivityIndicator color={Colors.light.primary} />
      )}
    </View> : null}
  </View>;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  hidden: { opacity: 0 },
  loading: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center", backgroundColor: Colors.light.background },
});
