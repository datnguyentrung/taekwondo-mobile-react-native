# 03 — Cache Architecture

Nguyên tắc: mở rộng `sqliteQueryCache.ts`; không thêm dependency; không bảng domain; không tạo hệ thống cache song song.

## 1. Phân loại chiến lược
S0 không cache · S1 memory · S2 SQLite query cache · S3 domain table · S4 outbox · S5 key-value/SecureStore.
Kết quả đề xuất (call-site, theo script): S2 = 62 GET, S1 = 74, S0 = 213 (gồm toàn bộ ghi), S5 = 1. S3 = 0. S4 = 0 phê duyệt.

## 2. Thành phần
```
src/infrastructure/query/
  cachePolicy.ts      NONE|SHORT|STANDARD|LONG|STATIC
  persistedQuery.ts   useCachedQuery / useCachedInfiniteQuery
  queryCacheStore.ts  read/write/deleteByScope/purgeExpired/enforceBudget
  networkStatus.ts    onlineManager + phân biệt offline / backend-down
src/infrastructure/database/schema/queryCache.schema.ts  (migration 0002)
sửa: sqliteQueryCache.ts, useInfinitePageQuery.ts
```
```ts
useCachedQuery({ queryKey: courseKeys.detail(id), queryFn: ({signal}) => courseApi.get(id, {signal}),
                 cachePolicy: 'STANDARD', enabled: !!id });
useInfinitePageQuery({ queryKey: courseKeys.list(filters), fetchPage, getItemId, cachePolicy: 'STANDARD' });
// mutation: onSuccess → invalidateEntity([courseKeys.detail(id), courseKeys.list()])  // memory + query_cache
```
Filter nằm trong queryKey → entry riêng. Search khác rỗng → không persist. Query phụ thuộc: `enabled` + id cha trong key.

## 3. Scope
- Dữ liệu tenant: `t=<tenant>:u=<user>`; dữ liệu theo người: thêm `p=<person>`.
- Permission signature là cột `perm_sig`, không nằm trong key; lệch = miss + xóa dòng.
- Không persist: token, mật khẩu, OTP, ảnh/embedding khuôn mặt.
- Cache permission chỉ để ẩn/hiện UI, không cấp quyền.

## 4. Cache policy
| Policy | staleTime | gcTime | Persist TTL | Offline grace | Nhãn dữ liệu cũ |
|---|---|---|---|---|---|
| NONE | 0 | 1m | không persist | không | — |
| SHORT | 30s | 10m | 6h | 24h | >30m |
| STANDARD | 5m | 10m | 24h | 72h | >1h |
| LONG | 30m | 30m | 7d | 14d | >1d |
| STATIC | ∞ | 1h | 30d (xóa khi version/permission đổi) | 30d | >7d |
staleTime = còn tươi; gcTime = giữ RAM khi không dùng; persist TTL = chấp nhận từ SQLite khi online; offline grace = giới hạn riêng khi mất mạng.

## 5. Luồng UX
Có data → không full-screen loading, kể cả khi lỗi; lỗi nền → banner nhẹ "dữ liệu lúc HH:mm"; không data + lỗi → empty + thử lại. 401 → refresh (đã có), 403 → báo không có quyền, không fallback cache. Offline → query `paused`, cắt axios-retry. Reconnect → refetch query đang active, có jitter.

## 6. Mở app offline (cần duyệt Q2)
Bootstrap lỗi mạng + còn token + còn snapshot → `offline-readonly` (chỉ đọc, ghi bị tắt). Online lại → `getAccount` → `authenticated` hoặc `invalidateSession`.

## 7. Security & cleanup
`invalidateSession`/`selectTenant`/`switchContext` gọi `queryCacheStore.deleteByScope`. PII chỉ trong scope user, xóa khi logout. Không persist sinh trắc. Log không ghi payload. Không mã hóa at-rest (Q3).

## 8. Schema
Trước 2 bảng → sau 3 bảng (+`query_cache`).
```
query_cache(cache_key TEXT PK, scope_key TEXT NOT NULL, perm_sig TEXT NOT NULL, payload TEXT NOT NULL,
  size_bytes INTEGER NOT NULL, cached_at INTEGER NOT NULL, expires_at INTEGER NOT NULL,
  policy TEXT NOT NULL, last_access INTEGER NOT NULL)
INDEX (scope_key), INDEX (expires_at)
```
Cleanup khi init: xóa hết hạn; ngân sách ≤20MB/≤500 dòng (xóa theo last_access); payload ≤512KB. Migration 0002 xóa dòng `app_metadata` key `qcache:v1:*`. `activity_feature_snapshot` giữ nguyên, bổ sung khai báo Drizzle.
