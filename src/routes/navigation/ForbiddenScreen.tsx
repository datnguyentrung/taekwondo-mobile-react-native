import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/shared/ui/ThemedText';
import { Colors, activeEffect, radii } from '@/theme';

export function ForbiddenScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.content}>
        <ThemedText style={styles.emoji} accessibilityElementsHidden>
          🔒
        </ThemedText>
        <ThemedText type="heading" style={styles.title}>
          Không có quyền truy cập
        </ThemedText>
        <ThemedText type="body" themeColor="textSecondary" style={styles.description}>
          Tài khoản hiện tại không được phép xem nội dung này. Vui lòng liên hệ
          quản trị viên nếu bạn cần quyền truy cập.
        </ThemedText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Về trang chủ"
          onPress={() => router.replace('/')}
          style={({ pressed }) => [
            styles.homeButton,
            activeEffect(pressed, 'pressed'),
          ]}
        >
          <ThemedText type="action" style={styles.homeButtonText}>
            Về trang chủ
          </ThemedText>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 10,
  },
  emoji: {
    fontSize: 44,
    lineHeight: 52,
    marginBottom: 6,
  },
  title: {
    textAlign: 'center',
  },
  description: {
    textAlign: 'center',
  },
  homeButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 24,
    marginTop: 12,
  },
  homeButtonText: {
    color: Colors.light.surface,
  },
});
