import { formatSyncReason, manualSyncDeadline, remainingSyncSeconds } from './manualSync';
it('uses server time despite a device clock being hours wrong', () => {
  const deadline = manualSyncDeadline('2026-12-08T11:35:00+07:00', '2026-12-08T11:30:00+07:00', 10_000);
  expect(deadline).toBe(310_000);
  expect(remainingSyncSeconds(deadline, 10_000)).toBe(300);
  expect(remainingSyncSeconds(deadline, 309_001)).toBe(1);
  expect(remainingSyncSeconds(deadline, 400_000)).toBe(0);
});
it('unlocks elapsed, missing or invalid deadlines', () => {
  expect(remainingSyncSeconds(null, 0)).toBe(0);
  expect(manualSyncDeadline(null, '', 0)).toBeNull();
  expect(manualSyncDeadline('invalid', '', 0)).toBeNull();
  expect(manualSyncDeadline('2026-12-08T11:00:00+07:00', '2026-12-08T11:30:00+07:00', 100)).toBe(100);
});
it('maps backend sync error and reason codes to Vietnamese messages', () => {
  expect(formatSyncReason('SOCIAL_ACCOUNT_NOT_LINKED')).toBe('Bài viết chưa được gắn với kênh mạng xã hội.');
  expect(formatSyncReason('SOCIAL_ACCOUNT_TOKEN_MISSING')).toBe('Kênh chưa được kết nối token.');
  expect(formatSyncReason('PROVIDER_ACCESS_DENIED')).toBe('Token kênh hết hạn hoặc thiếu quyền truy cập bài đăng.');
  expect(formatSyncReason('UNKNOWN_CODE', 'Mặc định')).toBe('Mặc định');
  expect(formatSyncReason(null)).toBe('Kênh hoặc token chưa sẵn sàng.');
});
