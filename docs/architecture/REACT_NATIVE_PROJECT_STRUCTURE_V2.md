# React Native Project Structure v2

> Trạng thái: nguồn chuẩn hiện hành cho Expo SDK 58, React Native 0.88 và Expo Router 58 trên iOS và Android.

## Mục tiêu

Mỗi quyết định đặt file phải trả lời được: ai sở hữu hành vi, interface được cung cấp là gì, phần nào phụ thuộc nền tảng và thay đổi implementation có ảnh hưởng caller không. Không tách file theo số dòng; chỉ tách khi có từ hai trách nhiệm thay đổi độc lập.

## Luồng phụ thuộc

```text
src/app -> src/routes/navigation -> src/features -> src/shared -> src/infrastructure
```

- `app` chỉ ánh xạ route, params, guard và layout.
- `routes/navigation` sở hữu navigation shell, permission guard và screen chrome.
- Mỗi `features/<feature>` sở hữu UI và nghiệp vụ của chính feature đó.
- `shared` chỉ chứa abstraction đã có nhiều chủ sở hữu độc lập.
- `infrastructure` chứa adapter HTTP, storage, database, MQTT, logging và không import screen/component.

## Cây thư mục chuẩn

```text
src/
├── app/                         # Expo Router entries và composition
├── providers/                   # Runtime providers
├── routes/navigation/           # Stack/tab shell, guards, headers
├── features/<feature>/
│   ├── api/ components/ constants/ domain/ hooks/
│   ├── queries/ screens/ services/ store/
│   └── index.ts                 # Public API có chủ đích
├── shared/{ui,hooks,domain,utils}
├── infrastructure/{database,storage,http,mqtt,query}
├── config/
└── theme/
```

Chỉ tạo subfolder khi có file thực. Feature nhỏ có thể bắt đầu bằng `screens/`, `api/` và `domain/`.

## Ranh giới trách nhiệm

| Vai trò | Được chứa | Không được chứa |
|---|---|---|
| `app/**/*.tsx` | Route entry, params, guard, layout | API call, business rule, form lớn |
| `screens/` | Composition, UI state, navigation/toast callback | Transport call, cache mutation, thuật toán nghiệp vụ |
| `components/` | Render và interaction cục bộ | Quy trình nhiều bước, cache policy |
| `hooks/` | Điều phối state/use case cho UI | JSX lớn, DTO công khai |
| `queries/` | Query key, API call, mutation, optimistic update, invalidation | Navigation/toast |
| `domain/` | Model, pure function, mapper không I/O | React, HTTP, platform API |
| `api/` | DTO, request/response, endpoint client | View model, navigation |
| `services/` | Multi-endpoint use case/testable policy | Screen state |
| `constants/` | Runtime values | Type/interface thuần |
| `*.types.ts` | Type/interface thuần | Runtime value/function |

## Native platform rules

- Ứng dụng chỉ hỗ trợ iOS và Android; không tạo route, script, config hoặc adapter cho browser.
- Dùng `.native.ts` cho implementation chung iOS/Android; chỉ dùng `.ios.ts` hoặc `.android.ts` khi thật sự khác.
- Native module nằm sau adapter/runtime provider và phải có fallback an toàn khi Expo Go không chứa module development build.
- Business rule, DTO và domain type không phụ thuộc platform. Dùng `Platform.OS` chỉ tại capability seam hoặc khác biệt UI thực sự cần thiết.

## Shared, import và migration rules

- Dùng alias `@/` khi đi qua boundary; không import từ `src/app` hoặc deep-import private implementation của feature khác.
- Promote vào `shared` khi có ít nhất hai feature độc lập dùng cùng semantics, API không mang policy feature gốc và module shared không import ngược feature.
- Khi di chuyển file: xác định owner, tìm caller/test, di chuyển implementation không tạo bản sao, cập nhật import/public API, rồi chạy typecheck/lint/test liên quan.

## UI và data flow

- Screen gọi hook/query của feature; query hook sở hữu API invocation, query key, mutation, optimistic update và invalidation.
- List API `PageResponse<T>` dùng infinite scroll qua `useInfinitePageQuery`; screen không gọi API client trực tiếp.
- List dùng `StackScreenLayout` theo thứ tự mode, search/create, rồi loading/empty/list. Detail dùng `FloatingActionBar`; destructive action cần confirmation, loading, toast và cache invalidation.
- Form ngắn dùng `KeyboardAvoidingView`, form dài dùng `KeyboardAwareScrollView`, chat dùng `KeyboardStickyView`; mỗi vùng chỉ dùng một cơ chế keyboard layout chính.

## Gate review

- Typecheck, lint và test liên quan phải pass.
- Android/iOS giữ navigation, permission và capability contract cũ.
- Query/cache logic nằm trong feature sở hữu; screen không gọi API client trực tiếp.
- Không còn import path cũ hoặc implementation trùng lặp.
