# 05 — Testing Checklist

Dùng mock `expo-sqlite` + migrator trong `jest.setup.ts` và mẫu `database.test.ts`. Mọi mục hiện **chưa kiểm tra**; khi làm, ghi mức: đọc source / jest / thiết bị / blocker.

- [~] Init DB; migration 0002 (jest mock migrator; chưa chạy trên SQLite thật)
- [x] Write/read, cache miss, cache hit (queryCacheStore.test.ts)
- [x] TTL hết hạn; offline grace (queryCacheStore.test.ts); stale label: chưa
- [x] JSON hỏng, payload quá lớn (queryCacheStore.test.ts)
- [ ] Ghi đồng thời cùng key (tuần tự, `cached_at` đơn điệu)
- [ ] Infinite: page 0, refresh, filter khác → key khác, search → không persist
- [ ] Mutation → invalidate cả memory và `query_cache`
- [~] Xóa theo scope: store test pass; luồng authSessionService chưa có test
- [ ] Đổi permission → miss + dọn dòng; cache permission không cấp quyền
- [ ] Logout, token hết hạn, refresh rejected → xóa cache user
- [~] 401 refresh có test sẵn; 403 không fallback chưa test
- [ ] Timeout, backend down, mất Internet, reconnect (chỉ query active, có jitter)
- [ ] App restart, foreground
- [ ] Cleanup hết hạn + ngân sách dung lượng
- [x] Offline-readonly bootstrap/verify (authSessionOffline.test.ts); ghi bị chặn (httpClient.test.ts)
- [ ] Không có token/PII/payload trong log
- [ ] Offline mutation: không áp dụng (S4 hoãn)
- [ ] Thiết bị thật: chế độ máy bay, đo thời gian mở màn Course lần 2
- [ ] Lệnh: `npx tsc --noEmit`, `npx eslint src`, `npx jest src/infrastructure src/features/course src/features/course-purchase`
