import { Linking } from 'react-native';

import { env } from '@/config/env';
import type { ToastContextValue } from '@/shared/ui/Toast';

export type SupportChannel = 'phone' | 'email' | 'zalo';

const phoneLabel = env.supportPhone.replace(/^(\d{3})(\d{4})(\d{3})$/, '$1 $2 $3');

export const supportContacts: Record<SupportChannel, { label: string; url: string }> = {
  phone: { label: phoneLabel, url: `tel:${env.supportPhone}` },
  email: { label: env.supportEmail, url: `mailto:${env.supportEmail}` },
  zalo: { label: phoneLabel, url: `https://zalo.me/${env.supportPhone}` },
};

/** Mở kênh hỗ trợ; nếu thiết bị không mở được thì hiện số/email để người dùng tự liên hệ. */
export async function openSupportContact(
  channel: SupportChannel,
  toast: ToastContextValue,
): Promise<void> {
  const { label, url } = supportContacts[channel];
  try {
    await Linking.openURL(url);
  } catch {
    toast.show({ message: `Không thể mở ứng dụng. Vui lòng liên hệ ${label}.`, variant: 'error' });
  }
}
