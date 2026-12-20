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

## Kết quả kiểm chứng (cập nhật 2026-12-20)
| Hạng mục | Kết quả | Cách kiểm |
|---|---|---|
| `tsc --noEmit` | Xanh | chạy |
| Jest: store cache, race logout/refetch/ghi SQLite | Pass (14 test `queryCacheStore.test.ts`, gồm 4 test race theo `cacheEpoch`) | jest |
| Jest: logout / logout-all / refresh bị từ chối / đổi tenant / đổi person / đổi account | Pass (`authSessionCacheCleanup.test.ts`) | jest |
| Jest: offline-readonly bootstrap + verify + 401 | Pass (`authSessionOffline.test.ts`) | jest |
| Jest: UI primitives disable khi offline, vẫn cho thao tác local, khôi phục khi online | Pass (`shared/ui/offlineReadOnly.test.tsx`) | jest |
| Migration 0002 trên SQLite thật (cài mới + nâng cấp DB có dữ liệu) và các câu SQL của store | Pass 9/9 trên SQLite 3.53.1 (`node scripts/verify-query-cache-migration.mjs`) | node:sqlite — **engine SQLite thật, nhưng không phải expo-sqlite trên thiết bị** |
| Thiết bị / emulator (banner, kill app, mất mạng khi đang dùng, reconnect) | **CHƯA CHẠY** | blocker bên dưới |

### Blocker kiểm thử thiết bị
- Máy này có Android SDK và AVD `Medium_Phone_API_37.0`, nhưng không có iOS (Windows).
- Luồng offline cần một phiên đã đăng nhập online trước; cần backend chạy được (`EXPO_PUBLIC_API_URL_JAVA`) và tài khoản test. Chưa có tài khoản test, và quy tắc của phiên không cho tự nhập mật khẩu thật.
- APK debug hiện có là bản dựng cũ, cần build lại trước khi test.

### Hướng dẫn kiểm thử thủ công (Android emulator hoặc máy thật)
1. `npx expo run:android`, đăng nhập tài khoản test khi online, mở vài màn hình (khóa học, lịch buổi tập, thông báo) để ghi cache.
2. **Kill app + mở lại khi online**: màn hình hiện dữ liệu ngay, rồi tự làm mới nền.
3. **Bật chế độ máy bay, kill app, mở lại**: vào được app (không màn hình lỗi phục hồi), banner "chế độ chỉ đọc" + "Cập nhật gần nhất", dữ liệu cache hiển thị, không spinner chờ timeout.
4. Offline: mọi nút Thêm/Lưu/Xóa/Duyệt/Từ chối/Gửi thông báo/FAB ghi bị mờ và không bấm được; điều hướng, tìm kiếm, lọc, đóng sheet, nút Hủy vẫn dùng được.
5. **Đang dùng thì mất mạng** (bật máy bay giữa chừng): banner xuất hiện, nút ghi mờ đi ngay, dữ liệu đang xem còn nguyên.
6. **Reconnect**: tắt máy bay, banner biến mất sau khi session được xác minh, nút ghi sáng lại, danh sách đang mở tự refetch.
7. Đăng xuất rồi mở lại offline: không còn dữ liệu của tài khoản cũ (dòng `query_cache` bị xóa); đăng nhập tài khoản khác không thấy dữ liệu tài khoản trước.
8. Đổi tenant / đổi person: dữ liệu scope cũ không còn.
