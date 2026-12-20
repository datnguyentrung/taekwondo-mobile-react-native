# 04 — Implementation Plan

Chưa triển khai. Chờ duyệt Q1–Q7 (mục cuối).

| Phase | Nội dung | File | Phụ thuộc | Acceptance | Rollback |
|---|---|---|---|---|---|
| P0 | Chạy jest/tsc/lint baseline; rà tay cột map hook/màn hình ở doc 02 & ghi chú doc 06; đo init DB | chỉ docs | — | baseline ghi rõ | bỏ doc |
| P1 | cachePolicy, queryCacheStore, migration 0002, useCachedQuery/Infinite, networkStatus, scope phân tầng, cleanup init, deleteByScope ở session, cắt retry offline | tạo 4 file + migration; sửa `sqliteQueryCache.ts`, `useInfinitePageQuery.ts`, `authSessionService.ts`, `AppProviders.tsx`, `useFeatureFlagRuntime.ts` | duyệt Q1–Q4 | test doc 05 đạt; logout xóa sạch; course không đổi hành vi | migration chỉ thêm bảng; revert code |
| P2 | Pilot: course (list/detail/schedules), course-purchase, class-session calendar | `*Queries.ts` | P1 | chuyển màn không full-screen loading; offline xem được; mutation cập nhật đúng | policy NONE per-query |
| P3 | Mở rộng S2 (62 GET): branch, announcement, notification, leave-request, attendance-history, student-enrollment, training-plan, leaderboard, catalog hiển thị | `*Queries.ts` | P2 ổn định | mỗi feature 1 dòng policy | per-feature |
| P3b | `offline-readonly` | `authSessionService.ts`, `auth.store.ts`, `app/_layout.tsx`, `SessionRecoveryScreen` | P1, Q2 | cold-start offline vào được màn đọc, không ghi | tắt bằng flag |
| P4 | Domain table — bỏ | — | — | — | — |
| P5 | Outbox — blocked (backend idempotency, conflict, dedupe) | — | backend | contract được duyệt | — |
| P6 | Xóa `readCached/writeCached` cũ, nút debug chỉ `__DEV__`, tsc/lint/jest/hiệu năng | `HomeScreen.tsx`, `sqliteQueryCache.ts` | P3 | xanh | — |

## Quyết định cần duyệt
Q1 thêm `query_cache` (2→3 bảng) · Q2 `offline-readonly` · Q3 PII không mã hóa at-rest, xử lý wallet · Q4 giữ/xóa `app_metadata` · Q5 vị trí docs (đang `docs/sqlite-offline/`) · Q6 pilot · Q7 hoãn S4.

## Trạng thái triển khai (cập nhật 2026-12-20)
| Phase | Trạng thái | Ghi chú |
|---|---|---|
| P0 | Xong (docs) | baseline: 3 suite fail có sẵn + `PushDeliveryTiles.test` fail có sẵn, không do thay đổi này |
| P1 | Xong | `query_cache` + migration 0002, `cachePolicy`, `queryCacheStore`, `persistedQuery`, `invalidateEntity`, `networkStatus`, `connectivity`; dọn cache khi logout/đổi tenant/đổi person |
| P2 | Xong | course (list, detail), course-purchase, class-session |
| P3 | Xong (một phần cố ý) | branch, class-session, leave-request, student-enrollment(+schedule), training-plan, enrollment-addon-purchase, announcement (history, detail, scheduled), notification (list), position, course-staff-assignment, course-member-roster. **Không persist**: recipients/target options (PII), notification detail (có thể bị thu hồi), pending count, roles/permissions (gần với phân quyền), attendance-history (dùng dữ liệu mock), leaderboard (chưa có query) |
| P3b | Xong | `offlineSession`, `connectivity`, chặn ghi ở `javaApi`, `ConnectivityBanner`, `verifyOfflineSession`, probe backend có backoff |
| P4 | Bỏ | không có nhu cầu search/filter offline |
| P5 | Blocked | cần idempotency-key từ backend |
| P6 | Xong | debug storage chỉ `__DEV__`; `logSQLite` không in payload `query_cache`; `app_metadata` giữ lại (không còn dùng cho cache) |

Chưa làm: disable từng nút ghi theo màn hình (dùng `useIsReadOnly()`), kiểm tra trên thiết bị, đo hiệu năng, retry mutation offline.

## Hoàn thiện Offline Read-only UI (2026-12-20)
- **Cơ chế duy nhất**: `useNetworkBlocked(requiresNetwork)` / `useIsReadOnly()` trong `infrastructure/query/connectivity.ts`. Các primitive dùng chung nhận prop `requiresNetwork` và OR vào `disabled` sẵn có: `AdminButton`, `AdminAddIconButton` (mặc định true), `PrimaryActionButton`, `PrimaryButton` (auth), `ConfirmationDialog` (nút xác nhận), `FloatingActionBar` (mỗi action), `FloatingActionButton` (nút + từng mục menu), `HeaderActionButton`, `AnnouncementActionButton`, `StepFlow` (bước cuối).
- **Tương thích Hybrid Permission**: `requiresNetwork` chỉ là *một điều kiện* trong biểu thức `disabled`. Khi có Global Permission / Resource Capability: quyền → quyết định *ẩn*; offline, điều kiện nghiệp vụ, pending → *disable*. Chỉ cần thêm điều kiện vào cùng chỗ, không phải gỡ lớp guard riêng.
- Lớp chặn thật vẫn ở `javaApi` interceptor (`OfflineWriteError`); UI chỉ báo trước.
- **Race**: `cacheEpoch` trong `queryCacheStore` — request bắt đầu trước logout/đổi scope không được ghi lại vào SQLite.
- P4: loại bỏ. P5 (offline mutation): **DEFERRED** (cần idempotency key + chính sách xung đột từ backend).
