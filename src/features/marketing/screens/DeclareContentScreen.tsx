import { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import { Link, Scan } from "reicon-react-native";
import { useRouter, type Href } from "expo-router";
import { KeyboardStickyView } from "react-native-keyboard-controller";

import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AppIcon } from "@/shared/ui/AppIcon";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import {
  AdminButton,
  AdminInfoBanner,
  AdminPickerField,
  AdminPickerSheet,
  type PickerOption,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors, hexToRgba, radii, typography } from "@/theme";
import { detectPlatformFromUrl } from "../domain/contentUrl";
import {
  useMarketingTeamOptions,
  useResolveMarketingPost,
  useSocialAccounts,
} from "../queries/socialAccountQueries";
import { useDeclareContentDraftStore } from "../store/declareContentDraft.store";

type ActivePicker = "team" | "account" | null;

export function DeclareContentScreen() {
  const router = useRouter();
  const setDraft = useDeclareContentDraftStore((s) => s.setDraft);
  const resetDraft = useDeclareContentDraftStore((s) => s.resetDraft);

  const teams = useMarketingTeamOptions();
  const [teamId, setTeamId] = useState("");
  const accounts = useSocialAccounts(teamId || undefined, !!teamId, true);
  const [accountId, setAccountId] = useState("");
  const [url, setUrl] = useState("");
  const [postId, setPostId] = useState("");
  const [error, setError] = useState("");
  const [activePicker, setActivePicker] = useState<ActivePicker>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [isInputFocused, setIsInputFocused] = useState(false);

  const resolution = useResolveMarketingPost();
  const generation = useRef(0);

  useEffect(() => {
    resetDraft();
    return () => {
      generation.current++;
    };
  }, [resetDraft]);

  const detectedPlatform = useMemo(() => detectPlatformFromUrl(url), [url]);

  const teamOptions = useMemo<PickerOption[]>(
    () =>
      teams.items.map((t) => ({
        value: t.marketingTeamId,
        label: t.name,
      })),
    [teams.items],
  );

  const accountOptions = useMemo<PickerOption[]>(
    () =>
      accounts.items
        .filter((a) => a.hasToken)
        .map((a) => ({
          value: a.marketingSocialAccountId,
          label: a.displayName,
          description: `${a.platform} · ${a.externalAccountId}`,
        })),
    [accounts.items],
  );

  const selectedTeam = teams.items.find((t) => t.marketingTeamId === teamId);
  const selectedAccount = accounts.items.find(
    (a) => a.marketingSocialAccountId === accountId,
  );

  const refresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        teams.refreshFirstPage(),
        teamId ? accounts.refreshFirstPage() : Promise.resolve(),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  const canResolve = Boolean(accountId && url.trim() && !resolution.isPending);

  const handleResolve = async () => {
    if (!canResolve || !selectedTeam || !selectedAccount) return;
    const request = ++generation.current;
    setError("");
    try {
      const result = await resolution.mutateAsync({
        id: accountId,
        url: url.trim(),
        postId: postId.trim() || undefined,
      });
      if (request !== generation.current) return;
      setDraft({
        teamId: selectedTeam.marketingTeamId,
        teamName: selectedTeam.name,
        accountId: selectedAccount.marketingSocialAccountId,
        accountName: selectedAccount.displayName,
        accountPlatform: selectedAccount.platform,
        url: url.trim(),
        postId: postId.trim(),
        resolved: result,
      });
      router.push("/marketing/content/create-details" as Href);
    } catch {
      if (request === generation.current) {
        setError(
          "Không lấy được bài. Kiểm tra URL, ID bài, token và quyền của kênh.",
        );
      }
    }
  };

  return (
    <>
      <StackScreenLayout
        keyboardAware
        keyboardBottomOffset={140}
        contentContainerStyle={styles.screenContent}
        onRefresh={refresh}
        refreshing={refreshing}
        title="Khai báo nội dung"
        onBackPress={resolution.isPending ? () => {} : () => router.back()}
        floatingContent={
          <KeyboardStickyView
            offset={{ closed: 0, opened: 0 }}
            style={styles.stickyDock}
          >
            <FloatingActionBar
              placement="screen"
              containerStyle={styles.dockedActionBar}
              includeBottomSafeArea={!isInputFocused}
              minBottomInset={isInputFocused ? 8 : 16}
              actions={[
                {
                  label: resolution.isPending
                    ? "Đang lấy thông tin..."
                    : "Lấy thông tin bài",
                  variant: "primary",
                  disabled: !canResolve,
                  onPress: () => void handleResolve(),
                  loading: resolution.isPending,
                },
              ]}
            />
          </KeyboardStickyView>
        }
      >
        <View style={styles.form}>
          {teams.isError ? (
            <AdminButton
              label="Tải lại nhóm"
              variant="secondary"
              onPress={() => void teams.refetch()}
            />
          ) : null}

          <AdminPickerField
            label="Nhóm nhận KPI *"
            valueLabel={selectedTeam?.name}
            placeholder="Nhấn để chọn nhóm nhận KPI"
            onPress={() => setActivePicker("team")}
          />

          <AdminPickerField
            label="Kênh đăng bài *"
            valueLabel={
              selectedAccount
                ? `${selectedAccount.displayName} (${selectedAccount.platform})`
                : undefined
            }
            placeholder={
              !teamId
                ? "Vui lòng chọn nhóm nhận KPI trước"
                : accounts.isInitialLoading
                  ? "Đang tải kênh..."
                  : "Nhấn để chọn kênh đăng bài"
            }
            onPress={() => {
              if (!teamId) return;
              setActivePicker("account");
            }}
          />

          {teamId &&
          !accounts.isInitialLoading &&
          accountOptions.length === 0 &&
          !accounts.isError ? (
            <AdminInfoBanner tone="warning">
              Nhóm chưa được cấp kênh đang hoạt động có token hợp lệ.
            </AdminInfoBanner>
          ) : null}

          <View style={styles.fieldGroup}>
            <ThemedText type="featureLabel" style={styles.label}>
              Đường dẫn bài đăng *
            </ThemedText>
            <View style={styles.inputRow}>
              <TextInput
                value={url}
                onChangeText={(value) => {
                  setError("");
                  setUrl(value);
                }}
                onFocus={() => setIsInputFocused(true)}
                onBlur={() => setIsInputFocused(false)}
                placeholder="Dán đường dẫn Facebook, TikTok..."
                placeholderTextColor={Colors.light.textSecondary}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                style={styles.textInputFlex}
              />
              <AppIcon
                icon={<Link />}
                size={18}
                color={Colors.light.textSecondary}
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <ThemedText type="featureLabel" style={styles.label}>
              ID bài (nếu URL không tự nhận diện được)
            </ThemedText>
            <TextInput
              accessibilityLabel="ID bài trên nền tảng"
              value={postId}
              onChangeText={(value) => {
                setError("");
                setPostId(value);
              }}
              onFocus={() => setIsInputFocused(true)}
              onBlur={() => setIsInputFocused(false)}
              placeholder="Nhập ID bài trên nền tảng (tùy chọn)..."
              placeholderTextColor={Colors.light.textSecondary}
              autoCapitalize="none"
              style={styles.inputBox}
            />
          </View>

          {error ? <AdminInfoBanner tone="warning">{error}</AdminInfoBanner> : null}

          <View style={styles.detectBox}>
            <AppIcon
              icon={<Scan />}
              size={18}
              color={detectedPlatform ? Colors.light.success : Colors.light.text}
            />
            <View style={styles.detectCopy}>
              <ThemedText type="featureLabel" style={styles.detectTitle}>
                {detectedPlatform
                  ? `Đã nhận diện nền tảng: ${detectedPlatform.toUpperCase()}`
                  : "Tự nhận diện nội dung"}
              </ThemedText>
              <ThemedText type="bodySmall" style={styles.detectSub}>
                Nền tảng, tiêu đề, ngày đăng sẽ được tự động điền ở bước tiếp theo
              </ThemedText>
            </View>
          </View>
        </View>
      </StackScreenLayout>

      <AdminPickerSheet
        visible={activePicker === "team"}
        title="Chọn nhóm nhận KPI"
        options={teamOptions}
        selectedValue={teamId}
        loading={teams.isInitialLoading}
        onSelect={(value) => {
          setTeamId(value);
          setAccountId("");
          setError("");
        }}
        onClose={() => setActivePicker(null)}
      />

      <AdminPickerSheet
        visible={activePicker === "account"}
        title="Chọn kênh đăng bài"
        options={accountOptions}
        selectedValue={accountId}
        loading={accounts.isInitialLoading}
        onSelect={(value) => {
          setAccountId(value);
          setError("");
        }}
        onClose={() => setActivePicker(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 140,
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
  form: {
    gap: 16,
  },
  fieldGroup: {
    gap: 8,
  },
  label: {
    color: Colors.light.text,
  },
  inputRow: {
    minHeight: 46,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.9),
    backgroundColor: Colors.light.surface,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  textInputFlex: {
    flex: 1,
    fontFamily: typography.bodySmall.fontFamily,
    fontSize: 14,
    color: Colors.light.text,
  },
  inputBox: {
    minHeight: 46,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.9),
    backgroundColor: Colors.light.surface,
    paddingHorizontal: 14,
    fontFamily: typography.bodySmall.fontFamily,
    fontSize: 14,
    color: Colors.light.text,
  },
  detectBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: Colors.light.backgroundElement,
    borderRadius: radii.md,
    padding: 12,
  },
  detectCopy: {
    flex: 1,
    gap: 2,
  },
  detectTitle: {
    color: Colors.light.text,
  },
  detectSub: {
    color: Colors.light.textSecondary,
  },
});
