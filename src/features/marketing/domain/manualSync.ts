export interface ManualSyncResult {
  status: 'ACCEPTED' | 'COOLDOWN' | 'UNAVAILABLE';
  reason: string | null;
  nextManualSyncAt: string | null;
  serverTime: string;
}
/** Convert server time to a local deadline so device clock skew cannot unlock early. */
export function manualSyncDeadline(next: string | null | undefined, server: string | undefined, receivedAt: number): number | null {
  if (!next) return null;
  const nextTime = Date.parse(next);
  const serverTime = server ? Date.parse(server) : receivedAt;
  return Number.isFinite(nextTime) && Number.isFinite(serverTime) ? receivedAt + Math.max(0, nextTime - serverTime) : null;
}
export function remainingSyncSeconds(deadline: number | null, now: number): number {
  return deadline === null ? 0 : Math.max(0, Math.ceil((deadline - now) / 1000));
}

const SYNC_REASON_LABELS: Record<string, string> = {
  CONTENT_NOT_PUBLISHED: "Chỉ đồng bộ được bài viết ở trạng thái đã đăng.",
  SOCIAL_ACCOUNT_NOT_LINKED: "Bài viết chưa được gắn với kênh mạng xã hội.",
  SOCIAL_ACCOUNT_DISABLED: "Kênh mạng xã hội đang bị tắt.",
  SOCIAL_ACCOUNT_TOKEN_MISSING: "Kênh chưa được kết nối token.",
  CREDENTIAL_REQUIRED: "Kênh chưa được kết nối token.",
  PROVIDER_NOT_CONFIGURED: "Hệ thống chưa cấu hình đồng bộ cho nền tảng này.",
  CREDENTIAL_CONFIGURATION_ERROR: "Hệ thống chưa cấu hình khóa bảo mật để giải mã token.",
  PROVIDER_ACCESS_DENIED: "Token kênh hết hạn hoặc thiếu quyền truy cập bài đăng.",
  ACCOUNT_MISMATCH: "Token kênh không khớp với tài khoản của bài đăng.",
  POST_NOT_ACCESSIBLE: "Không thể truy cập bài đăng trên nền tảng.",
  PROVIDER_RATE_LIMITED: "Đang chạm giới hạn gọi API nền tảng, vui lòng thử lại sau.",
  RATE_LIMITED: "Đang chạm giới hạn gọi API nền tảng, vui lòng thử lại sau.",
  PROVIDER_TIMEOUT: "Nền tảng đang phản hồi chậm, hệ thống sẽ tự thử lại.",
  PROVIDER_UNAVAILABLE: "Nền tảng đang tạm gián đoạn, hệ thống sẽ tự thử lại.",
  PROVIDER_IO_ERROR: "Lỗi kết nối tới nền tảng, hệ thống sẽ tự thử lại.",
  PROVIDER_REQUEST_FAILED: "Không thể lấy dữ liệu từ nền tảng, hệ thống sẽ tự thử lại.",
};

export function formatSyncReason(
  code: string | null | undefined,
  fallback = "Kênh hoặc token chưa sẵn sàng.",
): string {
  if (!code) return fallback;
  return SYNC_REASON_LABELS[code] ?? fallback;
}
