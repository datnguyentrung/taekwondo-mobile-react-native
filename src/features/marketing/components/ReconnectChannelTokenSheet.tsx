import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import {
  AdminField,
  AdminInfoBanner,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors } from "@/theme";
import type { SocialAccount } from "../api/socialAccounts.api";
import { SOCIAL_PLATFORM_META } from "./SocialPlatformBadge";

export function ReconnectChannelTokenSheet({
  visible,
  account,
  busy,
  onSaveToken,
  onSuccess,
  onClose,
}: {
  visible: boolean;
  account: SocialAccount;
  busy: boolean;
  onSaveToken: (accountId: string, accessToken: string) => Promise<SocialAccount>;
  onSuccess: (updated: SocialAccount) => void;
  onClose: () => void;
}) {
  const [token, setToken] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [previousVisible, setPreviousVisible] = useState(visible);
  // Reset before rendering the closed sheet, including closes initiated by its parent.
  if (previousVisible !== visible) {
    setPreviousVisible(visible);
    if (!visible) {
      setToken("");
      setError(null);
    }
  }

  const handleClose = () => {
    if (busy) return;
    setToken("");
    setError(null);
    onClose();
  };

  const handleSubmit = async () => {
    const trimmedToken = token.trim();
    if (!trimmedToken || busy) return;
    setError(null);
    setToken("");
    try {
      const updated = await onSaveToken(account.marketingSocialAccountId, trimmedToken);
      onSuccess(updated);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Không thể cập nhật Access Token. Vui lòng kiểm tra lại và thử lại.",
      );
    }
  };

  const platformMeta = SOCIAL_PLATFORM_META[account.platform];

  return (
    <BottomSheetWindow
      visible={visible}
      title="Cập nhật kết nối"
      accessibilityLabel="Cập nhật kết nối"
      backdropAccessibilityLabel="Đóng cập nhật kết nối"
      keyboardAware
      onClose={handleClose}
      footer={
        <FloatingActionBar
          placement="sheet"
          actions={[
            {
              label: "Cập nhật token",
              requiresNetwork: true,
              variant: "primary",
              disabled: !token.trim() || busy,
              loading: busy,
              onPress: () => void handleSubmit(),
            },
          ]}
        />
      }
    >
      <View style={styles.content}>
        <ThemedText type="bodySmall" style={styles.hintText}>
          {platformMeta.tokenHint}
        </ThemedText>

        {error ? <AdminInfoBanner tone="warning">{error}</AdminInfoBanner> : null}

        <AdminField
          label="Access Token mới"
          value={token}
          onChangeText={(next) => {
            setToken(next);
            if (error) setError(null);
          }}
          editable={!busy}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="Nhập token mới..."
        />

        <AdminInfoBanner tone="info">
          Kênh và toàn bộ dữ liệu số liệu đã thu thập trước đó sẽ được giữ nguyên khi bạn cập nhật token.
        </AdminInfoBanner>
      </View>
    </BottomSheetWindow>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 8,
    paddingBottom: 16,
    gap: 14,
  },
  hintText: {
    color: Colors.light.textSecondary,
  },
});
