import * as Clipboard from 'expo-clipboard';
import * as Crypto from 'expo-crypto';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import StackScreenLayout from '@/routes/navigation/layouts/StackScreenLayout';
import { ConfirmationDialog } from '@/shared/ui/ConfirmationDialog';
import { FloatingActionBar } from '@/shared/ui/FloatingActionBar';
import { ThemedText } from '@/shared/ui/ThemedText';
import { Colors, Spacing, activeEffect, radii, typography } from '@/theme';

import {
  ACCOUNT_DELETION_STATUS_META,
  accountDeletionApi,
  extractDeletionErrorCode,
  formatDeletionDate,
  normalizeAccountDeletionError,
  type AccountDeletionRequestResponse,
} from '../api/accountDeletionApi';
import {
  Field,
  InlineAlert,
  PasswordField,
  PrimaryButton,
} from '../components/PasswordFormPrimitives';
import { useAuthSession } from '../hooks/useAuthSession';
import { authSessionService } from '../services/authSessionService';

const PRESERVED_RECORDS = [
  'Hồ sơ cá nhân tại võ đường (Person của bạn và các võ sinh liên kết)',
  'Số dư học phí và lịch sử giao dịch/nạp tiền',
  'Ghi danh khóa học, lịch sử điểm danh và kết quả thi đai',
  'Dữ liệu trò chơi và đánh giá chuyên môn tại võ đường',
] as const;

export default function DeleteAccountScreen() {
  const { user, activeContext } = useAuthSession();
  const [currentPassword, setCurrentPassword] = useState('');
  const [reason, setReason] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<AccountDeletionRequestResponse | null>(
    null,
  );
  const [copied, setCopied] = useState(false);
  const [finishing, setFinishing] = useState(false);

  // Kept stable across retries so network loss never creates duplicate deletion requests.
  const idempotencyKeyRef = useRef<string | null>(null);
  const sessionClearedRef = useRef(false);
  const receiptIssuedRef = useRef(false);

  const ensureIdempotencyKey = useCallback(() => {
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = Crypto.randomUUID();
    }
    return idempotencyKeyRef.current;
  }, []);

  const clearLocalSessionOnce = useCallback(async () => {
    if (sessionClearedRef.current) return;
    sessionClearedRef.current = true;
    await authSessionService.invalidateSession('account-deleted');
  }, []);

  // Guarantee local session/account data is cleared even if user leaves screen after receipt is issued.
  useEffect(() => {
    return () => {
      if (receiptIssuedRef.current && !sessionClearedRef.current) {
        void clearLocalSessionOnce();
      }
    };
  }, [clearLocalSessionOnce]);

  const submitDeletion = useCallback(async () => {
    if (busy) return;
    if (!currentPassword.trim()) {
      const msg = 'Vui lòng nhập mật khẩu hiện tại để xác thực.';
      setError(msg);
      AccessibilityInfo.announceForAccessibility(msg);
      return;
    }

    setBusy(true);
    setError('');
    setConfirming(false);

    const idempotencyKey = ensureIdempotencyKey();

    try {
      const response = await accountDeletionApi.createRequest(
        {
          currentPassword,
          reason: reason.trim() ? reason.trim() : undefined,
        },
        idempotencyKey,
      );
      receiptIssuedRef.current = true;
      setReceipt(response);
      await Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success,
      ).catch(() => undefined);
      AccessibilityInfo.announceForAccessibility(
        'Đã tiếp nhận yêu cầu xóa tài khoản. Vui lòng lưu mã biên nhận trước khi đăng xuất.',
      );
    } catch (err: unknown) {
      const code = extractDeletionErrorCode(err);
      if (code === 'INVALID_CURRENT_PASSWORD') {
        // Fresh attempt only when password was rejected before request creation.
        idempotencyKeyRef.current = null;
      }
      const message = normalizeAccountDeletionError(err);
      setError(message);
      AccessibilityInfo.announceForAccessibility(message);
    } finally {
      setBusy(false);
    }
  }, [busy, currentPassword, ensureIdempotencyKey, reason]);

  const handleCopyReceipt = useCallback(async () => {
    if (!receipt) return;
    await Clipboard.setStringAsync(receipt.receiptToken);
    setCopied(true);
    await Haptics.selectionAsync().catch(() => undefined);
    AccessibilityInfo.announceForAccessibility('Đã sao chép mã biên nhận.');
  }, [receipt]);

  const handleFinishAndSignOut = useCallback(async () => {
    if (finishing) return;
    setFinishing(true);
    try {
      await clearLocalSessionOnce();
      router.replace('/(auth)/login');
    } finally {
      setFinishing(false);
    }
  }, [clearLocalSessionOnce, finishing]);

  const accountPhone = user?.phoneNumber ?? '—';
  const accountName = activeContext?.displayName ?? null;

  return (
    <StackScreenLayout
      title="Xóa tài khoản"
      refreshEnabled={false}
      floatingContent={
        !receipt ? (
          <FloatingActionBar
            actions={[
              {
                label: 'Quay lại',
                variant: 'outline',
                flex: 1,
                disabled: busy,
                onPress: () => router.back(),
              },
              {
                label: 'Xóa tài khoản',
                variant: 'primary',
                flex: 1.3,
                requiresNetwork: true,
                loading: busy,
                disabled: !currentPassword.trim() || busy,
                onPress: () => setConfirming(true),
              },
            ]}
          />
        ) : undefined
      }
    >
      <View style={[styles.content, !receipt ? styles.contentWithFloatingBar : null]}>
        {receipt ? (
          <>
            <InlineAlert kind="success">
              Yêu cầu xóa tài khoản đã được tiếp nhận. Vui lòng lưu lại mã biên
              nhận bên dưới để tra cứu trạng thái hoàn tất mà không cần đăng
              nhập.
            </InlineAlert>

            <View
              style={styles.card}
              accessibilityLabel="Thông tin biên nhận xóa tài khoản"
            >
              <ThemedText type="subtitle" style={styles.sectionTitle}>
                Biên nhận yêu cầu xóa
              </ThemedText>

              <View style={styles.metaRow}>
                <ThemedText type="bodySmall" themeColor="textSecondary">
                  Mã yêu cầu
                </ThemedText>
                <ThemedText type="body" style={styles.metaValue}>
                  {receipt.requestCode}
                </ThemedText>
              </View>

              <View style={styles.metaRow}>
                <ThemedText type="bodySmall" themeColor="textSecondary">
                  Trạng thái
                </ThemedText>
                <ThemedText type="body" style={styles.metaValue}>
                  {ACCOUNT_DELETION_STATUS_META[receipt.status]?.label ??
                    receipt.status}
                </ThemedText>
              </View>

              <View style={styles.metaRow}>
                <ThemedText type="bodySmall" themeColor="textSecondary">
                  Hạn xử lý (tối đa 7 ngày)
                </ThemedText>
                <ThemedText type="body" style={styles.metaValue}>
                  {formatDeletionDate(receipt.deadlineAt)}
                </ThemedText>
              </View>

              <View style={styles.metaRow}>
                <ThemedText type="bodySmall" themeColor="textSecondary">
                  Biên nhận có hiệu lực đến (30 ngày)
                </ThemedText>
                <ThemedText type="body" style={styles.metaValue}>
                  {formatDeletionDate(receipt.receiptExpiresAt)}
                </ThemedText>
              </View>

              <View style={styles.tokenBox}>
                <ThemedText type="bodySmall" themeColor="textSecondary">
                  Mã biên nhận tra cứu (chỉ hiển thị một lần)
                </ThemedText>
                <ThemedText
                  type="body"
                  selectable
                  style={styles.tokenText}
                  accessibilityLabel={`Mã biên nhận ${receipt.receiptToken}`}
                >
                  {receipt.receiptToken}
                </ThemedText>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  copied ? 'Đã sao chép mã biên nhận' : 'Sao chép mã biên nhận'
                }
                onPress={() => void handleCopyReceipt()}
                style={({ pressed }) => [
                  styles.copyButton,
                  activeEffect(pressed, 'pressed'),
                ]}
              >
                <ThemedText type="action" style={styles.copyButtonText}>
                  {copied ? 'Đã sao chép mã biên nhận' : 'Sao chép mã biên nhận'}
                </ThemedText>
              </Pressable>
            </View>

            <ThemedText type="bodySmall" themeColor="textSecondary">
              Tại màn hình Đăng nhập, chọn &ldquo;Tra cứu yêu cầu xóa&rdquo; và
              nhập mã biên nhận này để kiểm tra xác nhận hoàn tất.
            </ThemedText>

            <PrimaryButton
              label="Hoàn tất & Đăng xuất"
              busy={finishing}
              onPress={() => void handleFinishAndSignOut()}
            />
          </>
        ) : (
          <>
            <View style={styles.card}>
              <ThemedText type="subtitle" style={styles.sectionTitle}>
                Tài khoản đang đăng nhập
              </ThemedText>
              <ThemedText type="body" style={styles.accountPrimary}>
                {accountPhone}
              </ThemedText>
              {accountName ? (
                <ThemedText type="bodySmall" themeColor="textSecondary">
                  Hồ sơ hiện tại: {accountName}
                </ThemedText>
              ) : null}
            </View>

            <View style={styles.card}>
              <ThemedText type="subtitle" style={styles.sectionTitle}>
                Phạm vi & Thời hạn xử lý
              </ThemedText>
              <ThemedText type="bodySmall" style={styles.bullet}>
                • Xóa tài khoản đăng nhập trên toàn bộ hệ thống và tất cả cơ
                sở/võ đường liên kết.
              </ThemedText>
              <ThemedText type="bodySmall" style={styles.bullet}>
                • Phiên đăng nhập và quyền truy cập sẽ bị khóa ngay lập tức.
              </ThemedText>
              <ThemedText type="bodySmall" style={styles.bullet}>
                • Thời hạn xử lý hoàn tất: tối đa 7 ngày dương lịch.
              </ThemedText>
              <ThemedText type="bodySmall" style={styles.bullet}>
                • Sau khi gửi, bạn sẽ nhận mã biên nhận có hiệu lực 30 ngày để
                tra cứu kết quả tại màn hình đăng nhập.
              </ThemedText>
            </View>

            <View style={styles.card}>
              <ThemedText type="subtitle" style={styles.sectionTitle}>
                Dữ liệu võ đường được giữ lại
              </ThemedText>
              <ThemedText
                type="bodySmall"
                themeColor="textSecondary"
                style={styles.preservedIntro}
              >
                Để đảm bảo hoạt động đào tạo và tài chính của võ đường, các bản
                ghi nghiệp vụ sau sẽ không bị xóa:
              </ThemedText>
              {PRESERVED_RECORDS.map((item) => (
                <ThemedText key={item} type="bodySmall" style={styles.bullet}>
                  • {item}
                </ThemedText>
              ))}
            </View>

            <View style={styles.card}>
              <ThemedText type="subtitle" style={styles.sectionTitle}>
                Xác thực lại để tiếp tục
              </ThemedText>
              <Field label="Mật khẩu hiện tại">
                <PasswordField
                  value={currentPassword}
                  onChangeText={(value) => {
                    setCurrentPassword(value);
                    if (error) setError('');
                  }}
                  placeholder="Nhập mật khẩu hiện tại"
                  autoComplete="current-password"
                  textContentType="password"
                />
              </Field>

              <Field label="Lý do (không bắt buộc)">
                <TextInput
                  value={reason}
                  onChangeText={setReason}
                  placeholder="Ví dụ: Không còn sử dụng ứng dụng"
                  placeholderTextColor={Colors.light.textSecondary}
                  multiline
                  maxLength={250}
                  style={styles.reasonInput}
                  accessibilityLabel="Lý do xóa tài khoản"
                />
              </Field>
            </View>

            {error ? <InlineAlert>{error}</InlineAlert> : null}

            <ConfirmationDialog
              requiresNetwork
              visible={confirming}
              title="Xác nhận xóa tài khoản?"
              description="Tài khoản đăng nhập của bạn sẽ bị khóa ngay trên tất cả cơ sở và xóa hoàn toàn trong tối đa 7 ngày dương lịch."
              confirmLabel="Xác nhận xóa"
              cancelLabel="Hủy"
              confirmVariant="danger"
              actionOrder="cancel-confirm"
              pending={busy}
              onCancel={() => setConfirming(false)}
              onConfirm={() => void submitDeletion()}
            />
          </>
        )}
      </View>
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    gap: Spacing.three,
  },
  contentWithFloatingBar: {
    paddingBottom: 140,
  },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  sectionTitle: {
    color: Colors.light.text,
  },
  accountPrimary: {
    fontWeight: '600',
    color: Colors.light.text,
  },
  preservedIntro: {
    marginBottom: Spacing.one,
  },
  bullet: {
    color: Colors.light.text,
    lineHeight: 20,
  },
  reasonInput: {
    minHeight: 76,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    borderRadius: radii.md,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    color: Colors.light.text,
    backgroundColor: Colors.light.surface,
    textAlignVertical: 'top',
    ...typography.bodySmall,
  },
  metaRow: {
    gap: 2,
    paddingVertical: 2,
  },
  metaValue: {
    fontWeight: '600',
    color: Colors.light.text,
  },
  tokenBox: {
    marginTop: Spacing.one,
    padding: Spacing.three,
    borderRadius: radii.md,
    backgroundColor: Colors.light.background,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    gap: Spacing.one,
  },
  tokenText: {
    fontWeight: '600',
    color: Colors.light.text,
    letterSpacing: 0.4,
  },
  copyButton: {
    minHeight: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: Colors.light.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    marginTop: Spacing.one,
  },
  copyButtonText: {
    color: Colors.light.primary,
  },
});
