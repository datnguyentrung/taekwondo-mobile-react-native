import { useEffect, useState } from "react";
import { Keyboard, StyleSheet, View } from "react-native";
import { KeyboardStickyView } from "react-native-keyboard-controller";
import { useRouter, type Href } from "expo-router";

import { DefaultHeaderActions } from "@/routes/navigation/components/DefaultHeaderActions";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import { UserAvatar } from "@/shared/ui/UserAvatar";
import {
  AdminButton,
  AdminChip,
  AdminField,
  AdminInfoBanner,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors, hexToRgba, radii } from "@/theme";
import {
  socialAccountsApi,
  type InspectTokenResult,
} from "../api/socialAccounts.api";
import {
  SOCIAL_PLATFORM_META,
  SocialPlatformBadge,
} from "../components/SocialPlatformBadge";
import { useSocialAccountActions } from "../queries/socialAccountQueries";
import { useSocialAccountDraftStore } from "../store/socialAccountDraft.store";

function formatVerifyError(detail: string | null): string {
  switch (detail) {
    case "ACCOUNT_MISMATCH":
      return "Token không khớp với ID kênh đã nhập ở bước trước.";
    case "ACCOUNT_ID_REQUIRED":
      return "Nền tảng này yêu cầu nhập ID kênh ở bước trước.";
    case "ACCOUNT_NOT_ACCESSIBLE":
      return "Không thể truy cập kênh với token này. Vui lòng kiểm tra lại quyền hạn.";
    case "PROVIDER_UNAVAILABLE":
      return "Nhà cung cấp nền tảng chưa được cấu hình trên máy chủ.";
    case "RATE_LIMITED":
      return "Bạn kiểm tra quá nhanh. Vui lòng thử lại sau ít phút.";
    default:
      return "Xác thực token thất bại. Vui lòng kiểm tra lại Access Token và thử lại.";
  }
}

export function ConnectSocialAccountTokenScreen() {
  const router = useRouter();
  const toast = useToast();
  const draft = useSocialAccountDraftStore((s) => s.draft);
  const resetDraft = useSocialAccountDraftStore((s) => s.resetDraft);
  const actions = useSocialAccountActions();

  const [token, setToken] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [inspectResult, setInspectResult] = useState<InspectTokenResult | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);

  const platformMeta = SOCIAL_PLATFORM_META[draft.platform];

  useEffect(() => {
    const showSub = Keyboard.addListener("keyboardDidShow", () => setIsKeyboardVisible(true));
    const hideSub = Keyboard.addListener("keyboardDidHide", () => setIsKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const handleTokenChange = (next: string) => {
    setToken(next);
    // Require re-verification whenever the token text changes
    if (inspectResult) setInspectResult(null);
    if (verifyError) setVerifyError(null);
  };

  const handleVerifyConnection = async () => {
    const trimmedToken = token.trim();
    if (!trimmedToken || isVerifying) return;
    setIsVerifying(true);
    setVerifyError(null);
    setInspectResult(null);
    try {
      const result = await socialAccountsApi.verifyToken({
        platform: draft.platform,
        accessToken: trimmedToken,
        externalAccountId: draft.externalAccountId.trim() || undefined,
      });
      setInspectResult(result);
      if (!result.valid) {
        setVerifyError(formatVerifyError(result.detail));
      } else {
        toast.show({ message: "Xác thực kênh thành công", variant: "success" });
      }
    } catch (err) {
      setVerifyError(
        err instanceof Error
          ? err.message
          : "Không thể kết nối máy chủ để xác thực token.",
      );
    } finally {
      setIsVerifying(false);
    }
  };

  const handleSave = async () => {
    if (!inspectResult?.valid || !inspectResult.externalAccountId || actions.busy) {
      return;
    }
    const tokenValue = token.trim();
    const finalName =
      draft.displayName.trim() ||
      inspectResult.displayName?.trim() ||
      inspectResult.externalAccountId;

    try {
      await actions.save(null, {
        platform: draft.platform,
        externalAccountId: inspectResult.externalAccountId,
        displayName: finalName,
        marketingTeamIds: draft.marketingTeamIds,
        accessToken: tokenValue,
      });
      setToken("");
      resetDraft();
      toast.show({ message: "Đã lưu kênh quản lý mới", variant: "success" });
      router.replace("/marketing/social-accounts" as Href);
    } catch (err) {
      toast.show({
        message:
          err instanceof Error
            ? err.message
            : "Không thể lưu kênh. Vui lòng thử lại.",
        variant: "error",
      });
    }
  };

  const canVerify = token.trim().length > 0 && !isVerifying && !actions.busy;
  const canSave = Boolean(inspectResult?.valid && inspectResult.externalAccountId) && !actions.busy;

  return (
    <StackScreenLayout
      title="Kết nối mã kênh"
      rightActions={[<DefaultHeaderActions key="default-header-actions" />]}
      contentContainerStyle={styles.scrollContent}
      floatingContent={
        <KeyboardStickyView
          offset={{ closed: 0, opened: 0 }}
          style={styles.stickyDock}
        >
          <FloatingActionBar
            placement="screen"
            containerStyle={styles.dockedActionBar}
            includeBottomSafeArea={!isKeyboardVisible}
            minBottomInset={isKeyboardVisible ? 8 : 16}
            actions={[
              {
                key: "back",
                label: "Quay lại",
                variant: "outline",
                flex: 1,
                disabled: actions.busy,
                onPress: () => router.back(),
              },
              {
                key: "save",
                label: "Lưu kênh",
                requiresNetwork: true,
                variant: "primary",
                flex: 1.3,
                disabled: !canSave,
                loading: actions.busy,
                onPress: () => void handleSave(),
              },
            ]}
          />
        </KeyboardStickyView>
      }
    >
      <ThemedText type="caption" style={styles.stepLabel}>
        Bước 2/2 · Xác thực Access Token
      </ThemedText>

      {/* Tóm tắt thông tin từ bước 1 */}
      <View style={styles.summaryCard}>
        <SocialPlatformBadge platform={draft.platform} shape="rounded" size={40} />
        <View style={styles.summaryCopy}>
          <ThemedText type="featureLabel">
            {draft.displayName.trim() || platformMeta.label}
          </ThemedText>
          <ThemedText type="caption" style={styles.mutedText}>
            {platformMeta.label} · {draft.marketingTeamIds.length} nhóm quản lý
          </ThemedText>
        </View>
      </View>

      <AdminField
        label="Access Token *"
        value={token}
        onChangeText={handleTokenChange}
        editable={!isVerifying && !actions.busy}
        secureTextEntry
        placeholder="Dán Access Token của kênh..."
        helper={platformMeta.tokenHint}
      />

      <AdminButton requiresNetwork
        label="Kiểm tra kết nối"
        variant="secondary"
        disabled={!canVerify}
        loading={isVerifying}
        onPress={() => void handleVerifyConnection()}
      />

      {verifyError ? (
        <AdminInfoBanner tone="warning">{verifyError}</AdminInfoBanner>
      ) : null}

      {inspectResult?.valid ? (
        <View style={styles.verifiedCard}>
          <View style={styles.verifiedBadgeRow}>
            <AdminChip label="Kết nối hợp lệ" tone="success" />
          </View>

          <View style={styles.verifiedProfileRow}>
            <UserAvatar
              name={inspectResult.displayName ?? draft.displayName}
              imageUrl={inspectResult.avatarUrl}
              size={48}
            />
            <View style={styles.summaryCopy}>
              <ThemedText type="featureLabel">
                {inspectResult.displayName || draft.displayName}
              </ThemedText>
              <ThemedText type="caption" style={styles.mutedText}>
                ID kênh: {inspectResult.externalAccountId}
              </ThemedText>
            </View>
          </View>

          {inspectResult.permissions.length > 0 ? (
            <View style={styles.permissionsSection}>
              <ThemedText type="caption" style={styles.mutedText}>
                Quyền đã xác thực:
              </ThemedText>
              <View style={styles.chipRow}>
                {inspectResult.permissions.map((perm) => (
                  <AdminChip key={perm} label={perm} tone="info" />
                ))}
              </View>
            </View>
          ) : null}
        </View>
      ) : null}
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 140,
    gap: 16,
  },
  stepLabel: {
    color: Colors.light.primary,
    fontWeight: "600",
  },
  summaryCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.7),
  },
  summaryCopy: {
    flex: 1,
    gap: 2,
  },
  mutedText: {
    color: Colors.light.textSecondary,
  },
  verifiedCard: {
    padding: 14,
    gap: 12,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.success, 0.4),
  },
  verifiedBadgeRow: {
    flexDirection: "row",
  },
  verifiedProfileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  permissionsSection: {
    gap: 8,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  stickyDock: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
  },
  dockedActionBar: {
    position: "relative",
  },
});
