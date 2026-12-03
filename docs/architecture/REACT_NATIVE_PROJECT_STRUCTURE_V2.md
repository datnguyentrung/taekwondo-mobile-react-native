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
- Root tab screen dùng `BottomTabScreenLayout` (`src/routes/navigation/layouts/BottomTabScreenLayout.tsx`). Pushed/detail/list screen dùng `StackScreenLayout` (`src/routes/navigation/layouts/StackScreenLayout.tsx`).

### Quy ước `StackScreenLayout` & `FloatingActionBar` (tham chiếu màn "Khóa học chi tiết" — `AdminCourseDetailScreen.tsx` & `CourseActionButtons.tsx`)
- **Padding 4 phía & khoảng cách của vùng `content` / `list` (áp dụng chung cho mọi màn dùng `StackScreenLayout`)**: `paddingTop: 12`, `paddingHorizontal: 16`, `paddingBottom: 140` (khi có `floatingContent` để không bị thanh action che nội dung cuối; nếu không có `floatingContent` dùng `paddingBottom: 32`), và **`gap: 16`** giữa các component/section lớn.
- **`FloatingActionBar` (`src/shared/ui/FloatingActionBar.tsx`)**:
  - Truyền qua prop `floatingContent` của `StackScreenLayout` (mặc định `placement="screen"`, `paddingHorizontal: 20`, `paddingTop: 12`, `paddingBottom: Math.max(insets.bottom, 16)`, nền `hexToRgba(Colors.light.background, 0.94)`).
  - Bố cục nút chuẩn (như `CourseActionButtons`): nút phụ `variant: "outline"` (`flex: 1`), nút chính `variant: "primary"` (`flex: 1.3`), nút xóa `variant: "ghost"` (`flex: 0`, `width: 44`, `minWidth: 44`, `paddingHorizontal: 0`, `backgroundColor: "transparent"`, `borderWidth: 0`, icon `Trash6` `size={30}` màu `Colors.light.error`).
  - Destructive action cần confirmation (`ConfirmationDialog`), loading (`CancellableLoadingOverlay`), toast (`useToast`) và cache invalidation.

### Quy ước `BottomSheetWindow` (tham chiếu màn "Chỉnh sửa khóa học" — `CourseEditSheet.tsx` & `BottomSheetWindow.tsx`)
- **Padding & khoảng cách**:
  - `BottomSheetWindow` tự quản lý `paddingHorizontal: 20` (qua `contentPaddingHorizontal` mặc định), header cao `60` (`borderBottomWidth: StyleSheet.hairlineWidth`, `borderBottomColor: Colors.light.divider`), bo góc trên `radii.xl`, và `footer` ghim đáy (`left: 20`, `right: 20`, `bottom: 28`).
  - Vùng `formContainer` bên trong dùng: `paddingTop: 16`, `paddingBottom: 24`, `gap: 16`; mỗi nhóm chọn (`statusSection`) dùng `gap: 10`; lưới card trạng thái (`statusGrid`) `flexDirection: "row"`, `flexWrap: "wrap"`, `gap: 10`; hàng chip (`levelRow`) `gap: 8`.
- **Kiểu chữ**:
  - Tiêu đề section (`statusSectionTitle`): `ThemedText type="featureLabel"` với `fontSize: 14`, `fontWeight: "600"`, `color: Colors.light.text`.
  - Label card/option (`statusCardLabel`): `ThemedText type="bodySmall"` với `fontSize: 13`, `fontWeight: "500"` (khi selected: `fontWeight: "700"`).
- **Lướt lên khi sử dụng bàn phím**:
  - `BottomSheetWindow` mặc định dùng `KeyboardAwareScrollView` cho sheet cuộn. Với sheet chủ yếu là danh sách chọn, ưu tiên `keyboardAware={false}` để dùng `ScrollView` native và cuộn tự nhiên; sheet có ô tìm kiếm vẫn có thể dùng cách này, với inset bàn phím tự động trên iOS và bàn phím được đóng khi kéo. Với form cần tự cuộn tới ô nhập khi bàn phím mở, giữ chế độ keyboard-aware mặc định. Không lồng thêm cơ chế keyboard layout trong children; kiểm tra cuộn, chọn và bàn phím trên iOS/Android.
- **Quy tắc `heightRatio`**:
  - **Tuyệt đối không gắn `heightRatio`** nếu không có yêu cầu chỉ định rõ — để sheet tự co giãn theo nội dung (tối đa 80% viewport).
- **Action trong `BottomSheetWindow` (`footer` & `FloatingActionBar`)**:
  - Form 1 nút chính dùng `AdminButton` (`variant="primary"`) truyền vào prop `footer`.
  - Khi sheet có nhiều action ngang (như nút Hủy/Đặt lại/Áp dụng hoặc nhiều thao tác), dùng `FloatingActionBar` với `placement="sheet"` (tự động bỏ safe-area inset, `paddingHorizontal: 0`, `paddingTop: 0`, `backgroundColor: "transparent"`, `gap: 8`).
  - **Sheet lồng nhau (mở modal/sheet đè lên sheet đang mở, tham chiếu `PersonCreateSheet.tsx`)**: Truyền sheet con vào prop `overlay` của `BottomSheetWindow` cha và gắn `presentation="inline"` để không tạo `Modal` lồng `Modal` (tránh lỗi kẹt/che trên iOS/Android).
  - **Danh sách bên trong `BottomSheetWindow` (tham chiếu "Chọn chức vụ" — `PersonCreateSheet.tsx` & `CreateLeadSheet.tsx`)**: Với danh sách chọn/picker trong sheet, giữ mặc định `scrollable={true}` của `BottomSheetWindow` và render các item bằng `.map(...)` trong một `View` bọc ngoài (chỉ đặt `gap` và `paddingBottom`, **không đặt `flex: 1`** để `ScrollView` cuộn bình thường); tránh lồng `FlatList` vào trong `BottomSheetWindow` đang bật `scrollable={true}` vì sẽ gây lỗi `VirtualizedLists should never be nested inside plain ScrollViews`. Nếu bắt buộc phải dùng `FlatList` cho danh sách quá lớn, phải truyền `scrollable={false}` và `heightRatio` cho `BottomSheetWindow`.

### Quy ước màn danh sách (`AdministrationPrimitives.tsx`)
- Thứ tự bố cục chuẩn: mode/tabs (`AdminTabs`), thanh tìm kiếm + nút thêm mới, rồi loading (`AdminLoadingState`) / empty (`AdminEmptyState`) / list.
- **Bắt buộc sử dụng** `AdminSearchField` (thanh search) và `AdminAddIconButton` (dấu plus) từ `src/shared/ui/admin/AdministrationPrimitives.tsx` cho mọi màn hình danh sách có tìm kiếm/tạo mới.
- **Lưu ý layout hàng search + plus**: Khi đặt `AdminSearchField` và `AdminAddIconButton` trong cùng một hàng ngang (`flexDirection: "row"`, `alignItems: "center"`, `gap: 12`), **bắt buộc bọc `AdminSearchField` trong `<View style={{ flex: 1 }}>`** (vì `styles.search` nội bộ của `AdminSearchField` không có `flex: 1` nên sẽ bị co ngắn theo nội dung nếu không bọc).

### Quy ước bộ lọc (tham chiếu màn "Điểm danh" / "Chấm công" — `HistoryFilterContent.tsx` & `MultiSelectFilterContent.tsx`)
- **Vị trí icon**: Icon bộ lọc đặt trên header của `StackScreenLayout` (qua `rightContent` / `HeaderActionButton`).
- **Nội dung & kiểu chữ trong sheet lọc**: Mở bằng `BottomSheetWindow` (không gắn `heightRatio`), nội dung dùng `MultiSelectFilterContent` (chia nhóm theo `ThemedText type="featureLabel"`, các lựa chọn dùng `AdminChip` kèm nút chọn tất cả / xóa chọn), và `footer` dùng `FilterSheetActions` (2 nút Đặt lại / Áp dụng).
- Form ngắn dùng `KeyboardAvoidingView`, form dài dùng `KeyboardAwareScrollView`, chat dùng `KeyboardStickyView`; mỗi vùng chỉ dùng một cơ chế keyboard layout chính.

## Gate review

- Typecheck, lint và test liên quan phải pass.
- Android/iOS giữ navigation, permission và capability contract cũ.
- Query/cache logic nằm trong feature sở hữu; screen không gọi API client trực tiếp.
- Không còn import path cũ hoặc implementation trùng lặp.
