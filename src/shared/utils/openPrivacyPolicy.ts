import * as WebBrowser from 'expo-web-browser';

import { env } from '@/config/env';
import type { ToastContextValue } from '@/shared/ui/Toast';

/** Mở Chính sách quyền riêng tư (trang web công khai) trong trình duyệt trong app. */
export async function openPrivacyPolicy(toast: ToastContextValue): Promise<void> {
  try {
    await WebBrowser.openBrowserAsync(env.privacyPolicyUrl);
  } catch {
    toast.show({
      message: 'Không thể mở Chính sách quyền riêng tư. Vui lòng thử lại.',
      variant: 'error',
    });
  }
}
