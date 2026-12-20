import { useEffect, useMemo, useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import { Link } from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import {
  AdminButton,
  AdminChip,
  AdminInfoBanner,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors, hexToRgba, radii, typography } from "@/theme";
import { CONTENT_TYPE_OPTIONS } from "../constants/marketing.constants";
import {
  CONTENT_TITLE_MAX_LENGTH,
  limitContentTitle,
} from "../domain/contentTitle";
import {
  detectPlatformFromUrl,
  getPlatformLabel,
  isValidContentUrl,
  normalizeContentUrl,
} from "../domain/contentUrl";
import type { ContentType } from "../domain/marketing.types";
import { useResolveMarketingPost } from "../queries/socialAccountQueries";

export interface ContentFormValues {
  title: string;
  type: ContentType;
  url: string;
  externalPostId?: string;
}

export interface EditContentSheetProps {
  visible: boolean;
  onClose: () => void;
  initialValues: ContentFormValues;
  accountId?: string;
  externalPostId?: string;
  onSubmit: (values: ContentFormValues) => Promise<void> | void;
  submitting?: boolean;
  title?: string;
}

export function EditContentSheet({
  visible,
  onClose,
  initialValues,
  accountId,
  externalPostId,
  onSubmit,
  submitting = false,
  title = "Chỉnh sửa nội dung",
}: EditContentSheetProps) {
  const [contentUrl, setContentUrl] = useState(initialValues.url);
  const [postId, setPostId] = useState(externalPostId ?? "");
  const [contentTitle, setContentTitle] = useState(initialValues.title);
  const [contentType, setContentType] = useState<ContentType>(initialValues.type);
  const [resolvedForUrl, setResolvedForUrl] = useState<string | null>(null);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [resolveError, setResolveError] = useState<string | null>(null);
  const [titleError, setTitleError] = useState<string | null>(null);

  const resolution = useResolveMarketingPost();

  useEffect(() => {
    if (visible) {
      setContentUrl(initialValues.url);
      setPostId(externalPostId ?? "");
      setContentTitle(initialValues.title);
      setContentType(initialValues.type);
      setResolvedForUrl(null);
      setUrlError(null);
      setResolveError(null);
      setTitleError(null);
    }
  }, [
    externalPostId,
    initialValues.title,
    initialValues.type,
    initialValues.url,
    visible,
  ]);

  const normalizedInitialUrl = useMemo(
    () => normalizeContentUrl(initialValues.url),
    [initialValues.url],
  );
  const normalizedCurrentUrl = useMemo(
    () => normalizeContentUrl(contentUrl),
    [contentUrl],
  );
  const isUrlValid = useMemo(
    () => isValidContentUrl(contentUrl),
    [contentUrl],
  );
  const detectedPlatform = useMemo(
    () => detectPlatformFromUrl(contentUrl),
    [contentUrl],
  );
  const isUrlChanged = Boolean(
    normalizedCurrentUrl && normalizedCurrentUrl !== normalizedInitialUrl,
  );
  const isResolvedForCurrent =
    Boolean(normalizedCurrentUrl) && resolvedForUrl === normalizedCurrentUrl;
  const needsResolve =
    isUrlChanged && Boolean(accountId) && !isResolvedForCurrent;

  const canResolve = Boolean(
    accountId && isUrlValid && !resolution.isPending,
  );

  const handleResolve = async () => {
    if (!accountId) return;
    if (!isUrlValid) {
      setUrlError("Đường dẫn bài đăng không hợp lệ (cần bắt đầu bằng http:// hoặc https://).");
      return;
    }
    setUrlError(null);
    setResolveError(null);
    try {
      const result = await resolution.mutateAsync({
        id: accountId,
        url: contentUrl.trim(),
        postId: postId.trim() || undefined,
      });
      const nextUrl = (result.canonicalUrl || contentUrl).trim();
      setContentUrl(nextUrl);
      if (result.title?.trim()) {
        setContentTitle(limitContentTitle(result.title));
        setTitleError(null);
      }
      if (result.externalPostId) {
        setPostId(result.externalPostId);
      }
      setResolvedForUrl(normalizeContentUrl(nextUrl));
    } catch {
      setResolveError(
        "Không lấy được bài. Kiểm tra URL, ID bài, token và quyền của kênh.",
      );
    }
  };

  const handleSave = async () => {
    const trimmedUrl = contentUrl.trim();
    if (!trimmedUrl || !isValidContentUrl(trimmedUrl)) {
      setUrlError("Vui lòng nhập đường dẫn bài đăng hợp lệ.");
      return;
    }
    if (needsResolve) {
      setResolveError('Đường dẫn đã thay đổi — vui lòng bấm "Lấy thông tin bài" trước khi lưu.');
      return;
    }
    const trimmedTitle = contentTitle.trim();
    if (!trimmedTitle) {
      setTitleError("Vui lòng nhập tiêu đề nội dung.");
      return;
    }
    setUrlError(null);
    setResolveError(null);
    setTitleError(null);
    await onSubmit({
      title: trimmedTitle,
      type: contentType,
      url: trimmedUrl,
      externalPostId: postId.trim() || undefined,
    });
  };

  return (
    <BottomSheetWindow
      visible={visible}
      onClose={onClose}
      title={title}
      footer={
        <FloatingActionBar
          placement="sheet"
          actions={[
            {
              key: "cancel",
              label: "Hủy",
              variant: "outline",
              flex: 1,
              disabled: submitting || resolution.isPending,
              onPress: onClose,
            },
            {
              key: "save",
              label: "Lưu thay đổi",
              requiresNetwork: true,
              variant: "primary",
              flex: 1.3,
              disabled: needsResolve || resolution.isPending,
              loading: submitting,
              onPress: () => {
                void handleSave();
              },
            },
          ]}
        />
      }
    >
      <View style={styles.formContainer}>
        {/* 1. Đường dẫn bài đăng + Lấy thông tin bài */}
        <View style={styles.section}>
          <ThemedText type="featureLabel" style={styles.sectionTitle}>
            Đường dẫn bài đăng *
          </ThemedText>
          <View style={styles.inputRow}>
            <TextInput
              value={contentUrl}
              accessibilityLabel="Đường dẫn bài đăng"
              onChangeText={(text) => {
                setContentUrl(text);
                setUrlError(null);
                setResolveError(null);
              }}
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

          {detectedPlatform ? (
            <ThemedText type="caption" style={styles.mutedText}>
              Nền tảng nhận diện: {getPlatformLabel(detectedPlatform)}
              {isUrlChanged ? " · Đường dẫn mới khác bài gốc" : " · Đường dẫn giữ nguyên"}
            </ThemedText>
          ) : contentUrl.trim().length > 0 && !isUrlValid ? (
            <ThemedText type="caption" style={styles.errorText}>
              Đường dẫn cần bắt đầu bằng http:// hoặc https://
            </ThemedText>
          ) : null}

          {urlError ? (
            <ThemedText type="caption" style={styles.errorText}>
              {urlError}
            </ThemedText>
          ) : null}

          {isUrlChanged ? (
            <View style={styles.section}>
              <ThemedText type="featureLabel" style={styles.sectionTitle}>
                ID bài (nếu URL không tự nhận diện được)
              </ThemedText>
              <TextInput
                value={postId}
                accessibilityLabel="ID bài trên nền tảng"
                onChangeText={(text) => {
                  setPostId(text);
                  setResolveError(null);
                }}
                placeholder="Nhập ID bài trên nền tảng (tùy chọn)..."
                placeholderTextColor={Colors.light.textSecondary}
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.singleLineInput}
              />
            </View>
          ) : null}

          {accountId ? (
            <AdminButton
              label={
                resolution.isPending
                  ? "Đang lấy thông tin..."
                  : "Lấy thông tin bài"
              }
              variant="secondary"
              disabled={!canResolve}
              loading={resolution.isPending}
              onPress={() => {
                void handleResolve();
              }}
            />
          ) : null}

          {needsResolve ? (
            <AdminInfoBanner tone="warning">
              Đường dẫn đã thay đổi — nhấn "Lấy thông tin bài" để xác thực trước khi lưu.
            </AdminInfoBanner>
          ) : isUrlChanged && isResolvedForCurrent ? (
            <ThemedText type="caption" style={styles.successText}>
              Đã xác thực thông tin bài đăng mới.
            </ThemedText>
          ) : null}

          {resolveError ? (
            <AdminInfoBanner tone="warning">{resolveError}</AdminInfoBanner>
          ) : null}
        </View>

        {/* 2. Tiêu đề nội dung */}
        <View style={styles.section}>
          <ThemedText type="featureLabel" style={styles.sectionTitle}>
            Tiêu đề nội dung *
          </ThemedText>
          <TextInput
            value={contentTitle}
            accessibilityLabel="Tiêu đề nội dung"
            maxLength={CONTENT_TITLE_MAX_LENGTH}
            onChangeText={(text) => {
              setContentTitle(limitContentTitle(text));
              if (titleError) setTitleError(null);
            }}
            placeholder="Nhập tiêu đề nội dung"
            placeholderTextColor={Colors.light.textSecondary}
            multiline
            scrollEnabled={false}
            textAlignVertical="top"
            style={styles.autoGrowInput}
          />
          {titleError ? (
            <ThemedText type="caption" style={styles.errorText}>
              {titleError}
            </ThemedText>
          ) : null}
        </View>

        {/* 3. Loại nội dung */}
        <View style={styles.section}>
          <ThemedText type="featureLabel" style={styles.sectionTitle}>
            Loại nội dung
          </ThemedText>
          <View style={styles.chipRow}>
            {CONTENT_TYPE_OPTIONS.map((opt) => (
              <AdminChip
                key={opt.value}
                label={opt.label}
                selected={contentType === opt.value}
                onPress={() => setContentType(opt.value)}
              />
            ))}
          </View>
        </View>
      </View>
    </BottomSheetWindow>
  );
}

const styles = StyleSheet.create({
  formContainer: {
    paddingTop: 16,
    paddingBottom: 24,
    gap: 16,
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.light.text,
  },
  inputRow: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.9),
    backgroundColor: Colors.light.surface,
    paddingHorizontal: 14,
  },
  textInputFlex: {
    flex: 1,
    paddingVertical: 10,
    fontFamily: typography.bodySmall.fontFamily,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.light.text,
  },
  singleLineInput: {
    minHeight: 46,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.9),
    backgroundColor: Colors.light.surface,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontFamily: typography.bodySmall.fontFamily,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.light.text,
  },
  autoGrowInput: {
    minHeight: 46,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.9),
    backgroundColor: Colors.light.surface,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: typography.bodySmall.fontFamily,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.light.text,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  mutedText: {
    color: Colors.light.textSecondary,
  },
  successText: {
    color: Colors.light.success,
    fontWeight: "600",
  },
  errorText: {
    color: Colors.light.error,
  },
});
