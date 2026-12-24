import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  AccessibilityInfo,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/shared/ui/ThemedText';
import { Colors, Spacing, radii, typography } from '@/theme';

import {
  ACCOUNT_DELETION_STATUS_META,
  accountDeletionApi,
  formatDeletionDate,
  normalizeAccountDeletionError,
  type AccountDeletionReceiptResponse,
} from '../api/accountDeletionApi';
import {
  Field,
  InlineAlert,
  PrimaryButton,
  SecondaryButton,
} from '../components/PasswordFormPrimitives';

export default function DeletionReceiptLookupScreen() {
  const [receiptToken, setReceiptToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<AccountDeletionReceiptResponse | null>(
    null,
  );

  const lookup = useCallback(async () => {
    if (busy) return;
    const trimmed = receiptToken.trim();
    if (!trimmed) {
      const msg = 'Vui lòng nhập mã biên nhận.';
      setError(msg);
      AccessibilityInfo.announceForAccessibility(msg);
      return;
    }

    setBusy(true);
    setError('');
    setResult(null);

    try {
      const data = await accountDeletionApi.lookupReceipt(trimmed);
      setResult(data);
      const statusLabel =
        ACCOUNT_DELETION_STATUS_META[data.status]?.label ?? data.status;
      AccessibilityInfo.announceForAccessibility(
        `Trạng thái yêu cầu xóa tài khoản: ${statusLabel}.`,
      );
    } catch (err: unknown) {
      const message = normalizeAccountDeletionError(err);
      setError(message);
      AccessibilityInfo.announceForAccessibility(message);
    } finally {
      setBusy(false);
    }
  }, [busy, receiptToken]);

  const statusMeta = result
    ? ACCOUNT_DELETION_STATUS_META[result.status]
    : null;

  return (
    <SafeAreaView edges={['bottom']} style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <ThemedText type="bodySmall" themeColor="textSecondary">
            Nhập mã biên nhận bạn nhận được khi gửi yêu cầu xóa tài khoản để
            kiểm tra tiến độ xử lý mà không cần đăng nhập.
          </ThemedText>

          <Field label="Mã biên nhận">
            <TextInput
              value={receiptToken}
              onChangeText={(value) => {
                setReceiptToken(value);
                if (error) setError('');
              }}
              placeholder="Dán mã biên nhận của bạn"
              placeholderTextColor={Colors.light.textSecondary}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              onSubmitEditing={() => void lookup()}
              style={styles.input}
              accessibilityLabel="Mã biên nhận yêu cầu xóa tài khoản"
            />
          </Field>

          {error ? <InlineAlert>{error}</InlineAlert> : null}

          <PrimaryButton
            requiresNetwork
            label="Tra cứu trạng thái"
            busy={busy}
            disabled={!receiptToken.trim()}
            onPress={() => void lookup()}
          />

          {result ? (
            <View
              style={styles.resultCard}
              accessibilityLabel="Kết quả tra cứu yêu cầu xóa tài khoản"
            >
              <View style={styles.statusHeader}>
                <ThemedText type="subtitle" style={styles.resultTitle}>
                  {statusMeta?.label ?? result.status}
                </ThemedText>
                {statusMeta?.description ? (
                  <ThemedText type="bodySmall" themeColor="textSecondary">
                    {statusMeta.description}
                  </ThemedText>
                ) : null}
              </View>

              <View style={styles.divider} />

              <View style={styles.metaRow}>
                <ThemedText type="bodySmall" themeColor="textSecondary">
                  Mã yêu cầu
                </ThemedText>
                <ThemedText type="body" style={styles.metaValue}>
                  {result.requestCode}
                </ThemedText>
              </View>

              <View style={styles.metaRow}>
                <ThemedText type="bodySmall" themeColor="textSecondary">
                  Thời điểm tiếp nhận
                </ThemedText>
                <ThemedText type="body" style={styles.metaValue}>
                  {formatDeletionDate(result.requestedAt)}
                </ThemedText>
              </View>

              <View style={styles.metaRow}>
                <ThemedText type="bodySmall" themeColor="textSecondary">
                  Hạn xử lý (tối đa 7 ngày)
                </ThemedText>
                <ThemedText type="body" style={styles.metaValue}>
                  {formatDeletionDate(result.deadlineAt)}
                </ThemedText>
              </View>

              {result.completedAt ? (
                <View style={styles.metaRow}>
                  <ThemedText type="bodySmall" themeColor="textSecondary">
                    Thời điểm hoàn tất
                  </ThemedText>
                  <ThemedText type="body" style={styles.metaValue}>
                    {formatDeletionDate(result.completedAt)}
                  </ThemedText>
                </View>
              ) : null}

              <View style={styles.metaRow}>
                <ThemedText type="bodySmall" themeColor="textSecondary">
                  Biên nhận có hiệu lực đến (30 ngày)
                </ThemedText>
                <ThemedText type="body" style={styles.metaValue}>
                  {formatDeletionDate(result.receiptExpiresAt)}
                </ThemedText>
              </View>
            </View>
          ) : null}

          <SecondaryButton
            label="Quay lại đăng nhập"
            onPress={() => router.replace('/(auth)/login')}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    gap: Spacing.three,
  },
  input: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    borderRadius: radii.md,
    paddingHorizontal: Spacing.three,
    color: Colors.light.text,
    backgroundColor: Colors.light.surface,
    ...typography.body,
  },
  resultCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  statusHeader: {
    gap: Spacing.one,
  },
  resultTitle: {
    color: Colors.light.text,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.light.divider,
  },
  metaRow: {
    gap: 2,
    paddingVertical: 2,
  },
  metaValue: {
    fontWeight: '600',
    color: Colors.light.text,
  },
});
