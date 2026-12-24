import { Stack } from 'expo-router';
import { Colors } from '@/theme';

export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }}>
    <Stack.Screen name="forgot-password" options={{ headerShown: true, headerBackVisible: false, title: 'Quên mật khẩu', headerTintColor: Colors.light.text, headerShadowVisible: false }} />
    <Stack.Screen name="deletion-receipt" options={{ headerShown: true, headerBackVisible: false, title: 'Tra cứu yêu cầu xóa', headerTintColor: Colors.light.text, headerShadowVisible: false }} />
  </Stack>;
}
