import { useEffect, useState } from "react";
import { Keyboard, Pressable, StyleSheet, View } from "react-native";
import { KeyboardStickyView } from "react-native-keyboard-controller";
import { useRouter, type Href } from "expo-router";

import { DefaultHeaderActions } from "@/routes/navigation/components/DefaultHeaderActions";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import {
  AdminChip,
  AdminField,
  AdminLoadingState,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors, activeEffect, hexToRgba, radii } from "@/theme";
import type { SocialPlatform } from "../api/socialAccounts.api";
import {
  SOCIAL_PLATFORM_META,
  SOCIAL_PLATFORM_ORDER,
  SocialPlatformBadge,
} from "../components/SocialPlatformBadge";
import { useMarketingTeamOptions } from "../queries/socialAccountQueries";
import { useSocialAccountDraftStore } from "../store/socialAccountDraft.store";

export function CreateSocialAccountInfoScreen() {
  const router = useRouter();
  const draft = useSocialAccountDraftStore((s) => s.draft);
  const setDraft = useSocialAccountDraftStore((s) => s.setDraft);

  const [platform, setPlatform] = useState<SocialPlatform>(draft.platform);
  const [displayName, setDisplayName] = useState(draft.displayName);
  const [externalAccountId, setExternalAccountId] = useState(draft.externalAccountId);
  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>(draft.marketingTeamIds);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);

  const teams = useMarketingTeamOptions(true);
  const platformMeta = SOCIAL_PLATFORM_META[platform];

  useEffect(() => {
    const showSub = Keyboard.addListener("keyboardDidShow", () => setIsKeyboardVisible(true));
    const hideSub = Keyboard.addListener("keyboardDidHide", () => setIsKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const canContinue =
    displayName.trim().length > 0 &&
    (!platformMeta.requiresExternalId || externalAccountId.trim().length > 0);

  const toggleTeam = (teamId: string) => {
    setSelectedTeamIds((prev) =>
      prev.includes(teamId) ? prev.filter((id) => id !== teamId) : [...prev, teamId],
    );
  };

  const handleContinue = () => {
    if (!canContinue) return;
    setDraft({
      platform,
      displayName: displayName.trim(),
      externalAccountId: externalAccountId.trim(),
      marketingTeamIds: selectedTeamIds,
    });
    router.push("/marketing/social-accounts/connect" as Href);
  };

  return (
    <StackScreenLayout
      title="Thêm kênh mới"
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
                key: "continue",
                label: "Tiếp tục",
                variant: "primary",
                disabled: !canContinue,
                onPress: handleContinue,
              },
            ]}
          />
        </KeyboardStickyView>
      }
    >
      <ThemedText type="caption" style={styles.stepLabel}>
        Bước 1/2 · Thông tin kênh
      </ThemedText>

      <View style={styles.section}>
        <ThemedText type="featureLabel">Chọn nền tảng *</ThemedText>
        <View style={styles.platformGrid}>
          {SOCIAL_PLATFORM_ORDER.map((item) => {
            const selected = platform === item;
            const meta = SOCIAL_PLATFORM_META[item];
            return (
              <Pressable
                key={item}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => setPlatform(item)}
                style={({ pressed }) => [
                  styles.platformCard,
                  selected && styles.platformCardSelected,
                  activeEffect(pressed, "pressed"),
                ]}
              >
                <SocialPlatformBadge platform={item} shape="rounded" size={32} />
                <ThemedText
                  type="featureLabel"
                  style={selected ? styles.platformNameSelected : undefined}
                >
                  {meta.label}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <AdminField
        label="Tên kênh hiển thị *"
        value={displayName}
        onChangeText={setDisplayName}
        placeholder="VD: Fanpage câu lạc bộ"
      />

      <AdminField
        label={platformMeta.externalIdLabel}
        value={externalAccountId}
        onChangeText={setExternalAccountId}
        placeholder={platformMeta.externalIdPlaceholder}
        helper={
          platformMeta.requiresExternalId
            ? "Bắt buộc nhập để xác thực kênh ở bước tiếp theo."
            : "Có thể để trống; hệ thống sẽ tự lấy ID kênh khi kiểm tra kết nối."
        }
      />

      <View style={styles.section}>
        <ThemedText type="featureLabel">Nhóm quản lý</ThemedText>
        {teams.isInitialLoading ? (
          <AdminLoadingState />
        ) : (
          <View style={styles.chipRow}>
            {teams.items.map((team) => (
              <AdminChip
                key={team.marketingTeamId}
                label={team.name}
                selected={selectedTeamIds.includes(team.marketingTeamId)}
                onPress={() => toggleTeam(team.marketingTeamId)}
              />
            ))}
          </View>
        )}
        <ThemedText type="caption" style={styles.mutedText}>
          Nếu không chọn nhóm, chỉ quản trị viên có quyền sử dụng kênh này.
        </ThemedText>
      </View>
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
  section: {
    gap: 10,
  },
  platformGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  platformCard: {
    width: "48%",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.divider,
  },
  platformCardSelected: {
    borderColor: Colors.light.primary,
    backgroundColor: hexToRgba(Colors.light.primary, 0.06),
  },
  platformNameSelected: {
    color: Colors.light.primary,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  mutedText: {
    color: Colors.light.textSecondary,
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
