# 01 — Current State Audit (SQLite / React Query / Storage)

Trạng thái kiểm chứng: **đọc source**. Chưa chạy jest/tsc/lint, chưa đo trên thiết bị (xem mục 6).

## 1. Hạ tầng SQLite
| Thành phần | Bằng chứng | Nhận định |
|---|---|---|
| DB `taekwondo.db`, `openDatabaseSync` top-level, WAL, FK on | `src/infrastructure/database/database.ts` | Mở đồng bộ ngay khi import. |
| `initializeDatabase()` cache promise, retry khi lỗi | `database.ts` | Đúng. |
| Init không chặn render | `src/providers/AppProviders.tsx` (`DatabaseRuntime`) | Lỗi chỉ `console.error`. Reader/writer đều `await initializeDatabase()` nên không race. |
| 2 bảng: `app_metadata`, `activity_feature_snapshot` | migrations `0000`, `0001` | `0001` là SQL tay; schema Drizzle không khai báo bảng này (drift). |
| `app_metadata` bị dùng làm kho cache query | `src/infrastructure/query/sqliteQueryCache.ts` → `appMetadataRepository` | Sai mục đích: không có cột scope/size/expires/last_access. |

## 2. Persistent query cache hiện tại
- Envelope `{v:1, cachedAt, data}` JSON; TTL mặc định 24h chỉ kiểm tra khi đọc.
- Hydrate bằng `useSqliteQueryHydration` → `setQueryData(..., {updatedAt: cachedAt})` (SWR đúng nghĩa).
- Ghi trong `queryFn`; `useInfinitePageQuery` chỉ ghi page 0.
- Áp dụng thực tế: `useCourseCatalog` (không search), `usePersonCoursePurchaseHistory` (viết tay). 18 chỗ dùng `useInfinitePageQuery`, chỉ 1 truyền `sqliteCacheKey`.
- Scope: `useQueryCacheScope` → `t=<tenant>:u=<user>:p=<person>:perm=<FNV-1a>`.

## 3. Vấn đề phát hiện
| # | Mức | Vấn đề | Bằng chứng |
|---|---|---|---|
| R1 | Cao | Cold-start offline bị chặn: bootstrap lỗi mạng → `recoverable-error` → `SessionRecoveryScreen` | `authSessionService.bootstrap`; `app/_layout.tsx:32`; `auth.store.ts` |
| R2 | Cao | Logout/đổi tenant/person chỉ `queryClient.clear()`, không xóa SQLite | `authSessionService.ts` (invalidateSession, selectTenant, switchContext) |
| R3 | Cao | Không purge dòng hết hạn/orphan; không giới hạn dung lượng | `readCachedQuerySnapshot` |
| R4 | TB | Scope gồm person + perm hash → nhân bản dữ liệu cấp tenant, đổi quyền = miss toàn bộ | `useQueryCacheScope.ts` |
| R5 | TB | Mutation chỉ invalidate memory; SQLite giữ bản trước mutation nếu app bị kill | `registerCreatedCourse`, các `onSuccess` |
| R6 | TB | Logic hydrate/write bị lặp ở `useInfinitePageQuery` và `coursePurchaseQueries` | 2 file |
| R7 | TB | Retry chồng: axios-retry 3 lần × React Query `retry:1` khi offline | `httpClient.ts`, `queryClient.ts` |
| R8 | TB | `onlineManager.setOnline` nằm trong feature activities; chưa phân biệt mất Internet / backend chết | `useFeatureFlagRuntime.ts` |
| R9 | Thấp | `catch {}` nuốt lỗi; dòng JSON hỏng không bị xóa | `sqliteQueryCache.ts` |
| R10 | Thấp | Query key scope không nhất quán (list có scope, detail không) | `courseCatalogQueries.ts` |
| R11 | Thấp | Nút debug `storageLogger.logSQLite()` trong HomeScreen, chưa rõ có vào release | `HomeScreen.tsx` |
| R12 | Thấp | Ghi SQLite `void` không tuần tự theo key | `useInfinitePageQuery.ts` |

Không phải vấn đề: hydrate không gây sai dữ liệu (chỉ chạy khi memory trống, giữ `updatedAt` cũ nên vẫn refetch); migration không chặn render. Chưa có bằng chứng cần `SQLiteProvider`.

## 4. Code trùng lặp
| Logic | File | Dùng chung đề xuất | Xóa sau migrate |
|---|---|---|---|
| hydrate+write tay cho `useQuery` | `coursePurchaseQueries.ts` | `useCachedQuery` | block tay |
| hydrate+write trong infinite | `useInfinitePageQuery.ts` | core chung | import trực tiếp |
| dựng cache key tay | `courseCatalogQueries.ts` | key sinh từ queryKey + scope | `sqliteCacheKey` useMemo |
| online/offline | `useFeatureFlagRuntime.ts` | `networkStatus.ts` | khối `onlineManager` |
| snapshot feature flags | `featureSnapshotStorage.ts` | **giữ riêng** (version đơn điệu, scope GLOBAL) | — |

## 5. Số liệu đo
Xem `02-api-feature-inventory.md` và `06-cache-invalidation-matrix.md` (sinh bằng script). Tóm tắt: 51 thư mục feature; 1 transport `javaApi`; 356 call-site (350 literal, 333 endpoint duy nhất, 6 dynamic); 92 query (+18 wrapper), 91 mutation; 23 key factory.

## 6. Chưa kiểm chứng
Thời gian init/migrate DB; kích thước DB thực; baseline jest/tsc/lint; nút debug trong release; `isInternetReachable` khi backend chết; backend có idempotency không; màn hình dùng từng query.
