# React Native Project Structure v2

> Trạng thái: nguồn chuẩn hiện hành cho Expo SDK 58, React Native 0.88 và Expo Router 58 trên iOS và Android.

## Quy tắc tối thượng: Tái sử dụng First (Reuse First)

- **Tuyệt đối đặt việc tái sử dụng lên hàng đầu, việc tạo mới để sau.**
- Trước khi tạo bất kỳ component UI mới nào trong `features/` hoặc `shared/`, **bắt buộc rà soát danh mục component đang có trong `src/shared/ui/`**. Nếu đã có component đáp ứng phù hợp mục đích (hoặc chỉ cần mở rộng props nhẹ mà không phá vỡ caller cũ), **sử dụng luôn** — không tự viết lại bản sao cục bộ.
- **Ưu tiên dùng token từ `@/theme` (`src/theme/`)**: Luôn sử dụng `typography` (qua `ThemedText` hoặc `typography.*`), `effects` (`effects.soft`, v.v.), `Colors`, `radii`, `Spacing`, `Gradients` thay vì tự hard-code `fontSize`/`fontFamily`, `shadow*`/`elevation`, màu hex, bo góc hay khoảng cách lặp lại.

### Danh mục toàn bộ component trong `src/shared/ui/`
- **Cơ bản & Typography / Icon / Media**:
  - `src/shared/ui/ThemedText.tsx` — Text chuẩn theo theme & typography.
  - `src/shared/ui/ThemedView.tsx` — View nền theo theme.
  - `src/shared/ui/AppIcon.tsx` — Wrapper render icon (`reicon-react-native`).
  - `src/shared/ui/MarkdownText.tsx` — Hiển thị nội dung Markdown.
  - `src/shared/ui/UserAvatar.tsx` — Avatar người dùng.
  - `src/shared/ui/StatusBadge.tsx` — Nhãn trạng thái (pill/badge).
  - `src/shared/ui/ExternalLink.tsx` — Mở liên kết ngoài.
- **Sheet, Dialog, Popover, Toast & Loading**:
  - `src/shared/ui/BottomSheetWindow.tsx` — Bottom sheet chuẩn (hỗ trợ `scrollable`, `footer`, `overlay`, `presentation="inline"`).
  - `src/shared/ui/ConfirmationDialog.tsx` — Hộp thoại xác nhận (đặc biệt cho destructive action).
  - `src/shared/ui/PickerPopover.tsx` — Popover chọn nhanh.
  - `src/shared/ui/DatePickerSheet.tsx` — Sheet chọn ngày.
  - `src/shared/ui/CancellableLoadingOverlay.tsx` — Overlay loading có thể hủy.
  - `src/shared/ui/skeleton/` (`index.ts`, `SkeletonBlock.tsx`, `SkeletonText.tsx`, `SkeletonAvatar.tsx`, `SkeletonCard.tsx`, `SkeletonList.tsx`, `SkeletonTable.tsx`) — Bộ component Skeleton dùng chung có Shimmer Effect (hỗ trợ Reduce Motion).
  - `src/shared/ui/Toast/` (`index.ts`, `Toast.tsx`, `ToastProvider.tsx`) — Hệ thống thông báo toast (`useToast`).
- **Action Bar, Tabs, Filter & List**:
  - `src/shared/ui/FloatingActionBar.tsx` — Thanh action ghim đáy (`placement="screen" | "sheet" | "inline"`).
  - `src/shared/ui/StepFlow/` (`index.ts`, `StepFlow.tsx`, `StepIndicator.tsx`, `stepFlow.types.ts`) — Khối luồng nhiều bước (multi-step wizard) tích hợp `StepIndicator`, `FloatingActionBar` và `ConfirmationDialog`.
  - `src/shared/ui/FloatingActionButton.tsx` — Nút FAB nổi (hỗ trợ cả đơn hành động `onPress` và menu đa lựa chọn dạng speed-dial `actions` đồng bộ với màn chính).
  - `src/shared/ui/SegmentedControl.tsx` — Tab/segmented control lớn (`variant="surface" | "primary"`).
  - `src/shared/ui/MultiSelectFilterContent.tsx` — Nội dung bộ lọc đa chọn trong sheet.
  - `src/shared/ui/InfiniteListFooter.tsx` — Footer cho danh sách infinite scroll (`FlatList`).
- **Primitives theo nhóm nghiệp vụ & Navigation / Platform**:
  - `src/shared/ui/admin/AdministrationPrimitives.tsx` — Bộ primitive cho màn quản trị/danh sách (`AdminTabs`, `AdminSearchField`, `AdminAddIconButton`, `AdminButton`, `AdminChip`, `AdminLoadingState`, `AdminEmptyState`, `FilterSheetActions`, v.v.).
  - `src/shared/ui/commerce/CommercePrimitives.tsx` — Bộ primitive dùng chung cho commerce/list (`SegmentedTabs`, `RootLikeScreen`, v.v.).
  - `src/shared/ui/NavigationMenu/` (`index.ts`, `NavigationMenu.tsx`) — Menu điều hướng.
  - `src/shared/ui/platform/WebUnsupportedScreen.tsx` — Màn hình thông báo không hỗ trợ trên web.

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

### Mobile Data Fetching & Caching Rules
Áp dụng thống nhất cho toàn bộ Mobile App:

- **Priority Fetching:** Ưu tiên tải dữ liệu đang hiển thị, không gọi đồng loạt các API không cần thiết.
- **Lazy Loading:** Chỉ tải dữ liệu của tab hoặc màn hình khi người dùng truy cập.
- **Selective Prefetching:** Sau khi dữ liệu chính sẵn sàng, tải ngầm trang đầu tiên của những tab có khả năng được truy cập tiếp theo. Không prefetch toàn bộ mặc định.
- **Cache-first:** Hiển thị ngay dữ liệu cache nếu có, không tạo loading che mất dữ liệu hiện tại.
- **Background Refresh:** Tự động đồng bộ ngầm khi cache hết hạn. Giữ nguyên dữ liệu cũ nếu request thất bại.
- **Cache Update:** Sau khi mutation thành công, cập nhật trực tiếp các cache liên quan bằng `setQueryData`, kết hợp targeted invalidation để đồng bộ với backend.
- **Pagination:** Phân trang, lọc và sắp xếp tại backend đối với danh sách có khả năng tăng trưởng lớn.
- **Cache Isolation:** Query key phải phân biệt tenant, phạm vi người dùng, trạng thái và bộ lọc.
- **Pull-to-Refresh:** Chỉ tải lại dữ liệu thuộc phạm vi đang hiển thị.
- **Request Optimization:** Không gọi trùng API, không prefetch cache còn mới, hạn chế prefetch khi mạng yếu.
- **UI State:** Quản lý loading, error, empty state và scroll position độc lập theo từng tab. Không hiển thị nhầm dữ liệu giữa các tab.
- **Offline:** Giữ dữ liệu cache để đọc; các thao tác nghiệp vụ quan trọng phải được backend xác nhận.

Ưu tiên tái sử dụng TanStack Query và các shared hooks hiện có. Không bổ sung tầng cache hoặc API mới nếu chưa thực sự cần thiết.

### Quy ước Loading State, Skeleton & SQLite Cache-First (SWR)

- **Loại bỏ màn hình trống chỉ có `ActivityIndicator`**: Không render `ActivityIndicator` giữa màn hình trống khi chờ API danh sách hoặc chi tiết. Chỉ giữ spinner cho nút hành động, overlay có thể hủy (`CancellableLoadingOverlay`), hoặc footer phân trang (`InfiniteListFooter`).
- **Bộ component Skeleton dùng chung (`@/shared/ui/skeleton`)**:
  - **Bắt buộc** sử dụng `SkeletonBlock`, `SkeletonText`, `SkeletonAvatar`, `SkeletonCard`, `SkeletonList`, `SkeletonTable` từ `@/shared/ui/skeleton` — **tuyệt đối không tự vẽ `<View />` màu xám tĩnh**.
  - Mọi Skeleton phải dùng chung Shimmer Effect chạy trên UI thread (Reanimated `translateX` + `interpolate` `opacity` tạo vệt sáng rõ nét, độ tương phản `0.85` light / `0.14` dark, dải rộng `55%` tối thiểu `64px` trong `SkeletonBlock`) và **tôn trọng OS Reduce Motion** (`useSkeletonReducedMotion` / `useReducedMotion`).
- **Skeleton khớp bố cục thực tế từng màn**:
  - Mỗi màn hình/feature tự ghép Skeleton riêng từ bộ primitive dùng chung (ví dụ `CourseListSkeletons.tsx`) sao cho khớp kích thước, `padding`, `margin`, `borderRadius`, `gap` của nội dung thật để tránh layout shift. Không dùng chung một mẫu Skeleton cho mọi màn.
- **Giữ nguyên thành phần tĩnh**: Header, tab (`SegmentedControl`), thanh tìm kiếm (`AdminSearchField`), nút lọc và nút tạo mới phải luôn hiển thị và tương tác được trong suốt quá trình tải.
- **SQLite Cache-First & Stale-While-Revalidate (SWR)**:
  - Tận dụng `app_metadata` (`appMetadataRepository`) qua `@/infrastructure/query/sqliteQueryCache` (`useQueryCacheScope`, `buildScopedCacheKey`, `useSqliteQueryHydration`, hoặc option `sqliteCacheKey` của `useInfinitePageQuery`) để hydrate dữ liệu ngay khi mở màn từ cold start, không xây dựng hệ thống cache song song.
  - **Cô lập cache**: Mọi `queryKey` và `sqliteCacheKey` phải gắn với `tenantId`, `userId`, `personId` và chữ ký quyền (`permissionSignature`).
  - **Không xóa dữ liệu đang hiển thị**: Khi refetch, pull-to-refresh hoặc background sync thất bại/đang chạy, tuyệt đối giữ nguyên dữ liệu hiện có.
- **Phân biệt rõ 7 trạng thái UI**:
  1. `initial loading`: chưa có dữ liệu trong memory lẫn SQLite -> hiển thị Skeleton khớp layout.
  2. `background fetching`: đã có dữ liệu cache và đang đồng bộ ngầm -> giữ dữ liệu + banner trạng thái nhẹ không chặn thao tác.
  3. `refreshing`: Pull-to-Refresh -> `RefreshControl` tại chỗ, giữ dữ liệu cũ.
  4. `pagination loading`: tải trang tiếp theo -> `InfiniteListFooter`.
  5. `empty state`: API trả về rỗng khi không lỗi.
  6. `error state`: hiển thị lỗi kèm nút `Thử lại` (nếu đã có cache thì giữ cache và hiện banner lỗi nhẹ).
  7. `offline state`: phát hiện qua `expo-network` -> hiển thị dữ liệu cache nếu có kèm thông báo ngoại tuyến, hoặc màn trạng thái ngoại tuyến + `Thử lại` nếu chưa có cache.
- **Chống gọi API trùng lặp & không prefetch từ màn trước**: Deduplicate qua TanStack Query `queryKey` + kiểm tra `!isFetching` trong `useFocusEffect`; không dùng prefetch từ màn hình trước để che loading state.

### Quy ước Pull-to-Refresh (Bắt buộc & Cô lập theo màn)
- **Bắt buộc có Pull-to-Refresh**: Mọi màn hình/sheet có tải dữ liệu từ API sử dụng `StackScreenLayout`, `BottomTabScreenLayout`, hoặc `BottomSheetWindow` đều **bắt buộc** hỗ trợ Pull-to-Refresh (`onRefresh` + `refreshing`).
- **Tuyệt đối cô lập theo màn hiện tại**: `onRefresh` chỉ được gọi lại API/query của **chính màn hình hoặc sheet đang mở** (ví dụ `query.refetch()` / `refreshFirstPage()`). **Tuyệt đối không** dùng cơ chế refetch toàn bộ active queries (`useActiveQueriesRefresh` hoặc `queryClient.refetchQueries({ type: "active" })`) làm gọi lại các API của những màn hình đã mở trước đó.
- **Trường hợp `FlatList` / `SectionList` bên trong `StackScreenLayout` (`scrollEnabled={false}`)**: Gắn `RefreshControl` trực tiếp vào list và truyền `onRefresh` / `refreshing` của query thuộc màn đó.
- **Trường hợp `BottomSheetWindow`**: Truyền `onRefresh` và `refreshing` (kèm `refreshEnabled` nếu cần) khi sheet có dữ liệu tải từ API.

### Quy ước `StackScreenLayout`, `BottomTabScreenLayout` & `FloatingActionBar` (tham chiếu màn "Khóa học chi tiết" — `AdminCourseDetailScreen.tsx` & `CourseActionButtons.tsx`)
- **Padding 4 phía & khoảng cách của vùng `content` / `list` (áp dụng chung cho mọi màn dùng `StackScreenLayout`)**: `paddingTop: 12`, `paddingHorizontal: 16`, `paddingBottom: 140` (khi có `floatingContent` để không bị thanh action che nội dung cuối; nếu không có `floatingContent` dùng `paddingBottom: 32`), và **`gap: 16`** giữa các component/section lớn.
- **`FloatingActionBar` (`src/shared/ui/FloatingActionBar.tsx`)**:
  - Truyền qua prop `floatingContent` của `StackScreenLayout` hoặc `BottomTabScreenLayout` (mặc định `placement="screen"`, `paddingHorizontal: 20`, `paddingTop: 12`, `paddingBottom: Math.max(insets.bottom, 16)`, nền `hexToRgba(Colors.light.background, 0.94)`).
  - Bố cục nút chuẩn (như `CourseActionButtons`): nút phụ `variant: "outline"` (`flex: 1`), nút chính `variant: "primary"` (`flex: 1.3`), nút xóa `variant: "ghost"` (`flex: 0`, `width: 44`, `minWidth: 44`, `paddingHorizontal: 0`, `backgroundColor: "transparent"`, `borderWidth: 0`, icon `Trash6` `size={30}` màu `Colors.light.error`).
  - Destructive action cần confirmation (`ConfirmationDialog`), loading (`CancellableLoadingOverlay`), toast (`useToast`) và cache invalidation.
- **Giữ `FloatingActionBar` hiển thị phía trên bàn phím (áp dụng cho `StackScreenLayout` & `BottomTabScreenLayout`, tham chiếu `TopUpScreen.tsx` & `StudentLeaveRequestScreen.tsx`)**:
  - Khi màn hình có ô nhập liệu cần giữ thanh nút hành động luôn hiển thị ngay phía trên bàn phím, bọc `FloatingActionBar` trong `<KeyboardStickyView offset={{ closed: 0, opened: 0 }} style={styles.stickyDock}>` (`position: "absolute", left: 0, right: 0, bottom: 0, zIndex: 20`).
  - Truyền `containerStyle={styles.dockedActionBar}` (`position: "relative"`) để `KeyboardStickyView` quản lý vị trí trượt theo bàn phím, đồng thời đặt `includeBottomSafeArea={!isFocused}` và `minBottomInset={isFocused ? 8 : 16}` để nút bám sát mép trên bàn phím.

### Quy ước `FloatingActionButton` (`src/shared/ui/FloatingActionButton.tsx`, tham chiếu `TeamDetailActionFab.tsx` & `ChatbotRadialMenu.tsx`)
- **Đơn hành động vs Đa hành động (`actions`)**:
  - Khi FAB chỉ thực hiện 1 hành động (tạo mới, mở chat, v.v.), dùng `FloatingActionButton` với `onPress` (tùy chọn `label`, `draggable`).
  - Khi FAB cần bật lên nhiều lựa chọn (như 5 thao tác ở màn "Chi tiết nhóm" — `TeamDetailActionFab.tsx`), **bắt buộc dùng prop `actions: FloatingActionMenuItem[]`** của `FloatingActionButton` thay vì tự viết `Modal` / card menu cục bộ.
- **Quy chuẩn hiển thị menu đa lựa chọn (đồng bộ với menu 3 lựa chọn ở màn chính)**:
  - **Nền phủ**: Nền mờ `rgba(18, 20, 26, 0.56)` phủ toàn màn hình, chạm ra ngoài để đóng (`closeAccessibilityLabel`).
  - **Bố cục**: Các lựa chọn xếp dọc căn phải ngay phía trên nút FAB (`right: 16`, `bottom: 92`, `gap: 12`), hiệu ứng xuất hiện so le từ dưới lên (`openProgress`).
  - **Từng hàng lựa chọn**: Gồm **nhãn pill trắng bên trái** (`paddingHorizontal: 16`, `paddingVertical: 8`, `radii.pill`, `effects.card`, `ThemedText type="featureLabel"` `fontSize: 13`, `fontWeight: "700"`) và **nút icon tròn bên phải** (`52x52`, `radii.pill`, nền `Colors.light.surface`, viền `hexToRgba(accentColor, 0.22)` dày `1.5`, `...effects.floating`, icon `size={22}` màu `Colors.light.primary` hoặc `Colors.light.error` nếu `destructive: true`).
  - **Tương tác**: Hỗ trợ cả **chạm để mở menu rồi chạm mục** lẫn **nhấn giữ (400ms) và vuốt lên** để highlight (viền đậm `2.5`, nền pill `#FFF5F5`, vòng sáng ngoài) và thả tay chọn nhanh kèm haptic feedback.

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
  - **Giữ `footer` / `FloatingActionBar` hiển thị phía trên bàn phím trong `BottomSheetWindow`**: `BottomSheetWindow` bọc `footer` bằng `<KeyboardStickyView offset={{ closed: 0, opened: 0 }}>` gắn ở đáy sheet (`bottom: 0`, `paddingBottom: keyboardVisible ? 8 : 28`) và tự cộng bù chiều cao `footer` vào `bottomOffset` của `KeyboardAwareScrollView` để ô nhập cuộn lên ngay phía trên thanh nút thay vì bị bàn phím hoặc thanh nút che khuất. Khi `keyboardVisible`, `sheet` phải giữ `marginBottom: 0` (không cộng `insets.bottom` vào đáy sheet vì `KeyboardStickyView` đã tính theo chiều cao bàn phím từ đáy màn hình). Không tự bọc thêm `KeyboardStickyView` bên trong `children` của sheet.
  - **Sheet lồng nhau (mở modal/sheet đè lên sheet đang mở, tham chiếu `PersonCreateSheet.tsx`)**: Truyền sheet con vào prop `overlay` của `BottomSheetWindow` cha và gắn `presentation="inline"` để không tạo `Modal` lồng `Modal` (tránh lỗi kẹt/che trên iOS/Android).
  - **Danh sách bên trong `BottomSheetWindow` (tham chiếu "Chọn chức vụ" — `PersonCreateSheet.tsx` & `CreateLeadSheet.tsx`)**: Với danh sách chọn/picker trong sheet, giữ mặc định `scrollable={true}` của `BottomSheetWindow` và render các item bằng `.map(...)` trong một `View` bọc ngoài (chỉ đặt `gap` và `paddingBottom`, **không đặt `flex: 1`** để `ScrollView` cuộn bình thường); tránh lồng `FlatList` vào trong `BottomSheetWindow` đang bật `scrollable={true}` vì sẽ gây lỗi `VirtualizedLists should never be nested inside plain ScrollViews`. Nếu bắt buộc phải dùng `FlatList` cho danh sách quá lớn, phải truyền `scrollable={false}` và `heightRatio` cho `BottomSheetWindow`.
  - **Chuyển hướng từ `BottomSheetWindow` sang `StackScreenLayout` hoặc `BottomSheetWindow` khác**: Bắt buộc **chủ động chuyển màn / mở sheet đích trước, rồi mới đóng ngầm `BottomSheetWindow` hiện tại sau** — tuyệt đối không đóng sheet hiện tại trước rồi mới điều hướng, nhằm tránh hiện tượng nháy lộ màn nền hoặc giật chuyển cảnh trên iOS/Android.
  - **`BottomSheetWindow` với `scrollable={false}` + `FlatList` (quy tắc sát viền dưới & không để khoảng trắng dưới nút `footer`)**:
    - **Tuyệt đối không** gắn `paddingBottom: SHEET_BOTTOM_PADDING` lên `styles.sheet` hay `scrollContentWithFooter` (`paddingBottom: 90`) lên `<View style={styles.body}>` bọc ngoài `FlatList` khi `scrollable={false}` — làm vậy sẽ cắt cụt `FlatList` sớm, tạo một **dải nền trắng đặc** phía dưới item cuối và phía sau nút `footer`, khiến sheet nhìn như chưa sát viền dưới điện thoại.
    - Để `FlatList` tràn sát xuống hết viền dưới màn hình, và đặt `paddingBottom` (ví dụ `96`) ngay trong `contentContainerStyle` của chính `FlatList` để các item cuộn mượt qua dưới nút `footer` trong suốt mà item cuối vẫn không bị che.
    - Bắt buộc truyền `heightRatio` (ví dụ `0.8`) khi dùng `scrollable={false}` với `FlatList` (vì `<View>` không có `onContentSizeChange` để tự đo chiều cao sheet).
    - Đặt `AdminSearchField` vào `ListHeaderComponent` của `FlatList` (không đặt cố định ngoài `FlatList`), và đặt nút hành động của sheet vào prop `footer` dùng `<FloatingActionBar placement="sheet" ... />` (mặc định của `FloatingActionBar` là `backgroundColor: "transparent"` và `paddingTop: 0` để đồng bộ toàn app, không cấu hình nền trắng đặc lặp lại ở từng màn).

### Quy ước màn danh sách (`AdministrationPrimitives.tsx`, tham chiếu `PersonListView.tsx`)
- Thứ tự bố cục chuẩn: mode/tabs (`SegmentedControl` / `AdminTabs`), thanh tìm kiếm + nút thêm mới, rồi loading / error / empty / list.
- **Đặt tab + thanh tìm kiếm + nút thêm mới vào `ListHeaderComponent` của `FlatList`** (trên `StackScreenLayout` với `scrollEnabled={false}`, `refreshEnabled={false}` và `RefreshControl` gắn trực tiếp lên `FlatList`) — **không đặt cố định bên ngoài `FlatList`**, để khi cuộn hoặc pull-to-refresh toàn bộ vùng nội dung (kể cả tab và thanh tìm kiếm) kéo theo đồng bộ. Xử lý loading/error/empty trong `ListEmptyComponent` để `FlatList` và `ListHeaderComponent` luôn được mount và kéo làm mới được ở mọi trạng thái.
- **Bắt buộc sử dụng** `AdminSearchField` (thanh search) và `AdminAddIconButton` (dấu plus) từ `src/shared/ui/admin/AdministrationPrimitives.tsx` cho mọi màn hình danh sách có tìm kiếm/tạo mới.
- **Lưu ý layout hàng search + plus**: Khi đặt `AdminSearchField` và `AdminAddIconButton` trong cùng một hàng ngang (`flexDirection: "row"`, `alignItems: "center"`, `gap: 12`), **bắt buộc bọc `AdminSearchField` trong `<View style={{ flex: 1 }}>`** (vì `styles.search` nội bộ của `AdminSearchField` không có `flex: 1` nên sẽ bị co ngắn theo nội dung nếu không bọc).

### Quy ước tab filter lớn trên màn `StackScreenLayout` (tham chiếu "Tất cả / Đang học / Bảo lưu" — `StudentListScreen.tsx`, `PersonListView.tsx`, `SegmentedTabs` & `SegmentedControl.tsx`)
- **Component được share**:
  - Màn danh sách học viên (`src/features/student/screens/StudentListScreen.tsx`) dùng `PersonListView` (`src/features/person/components/PersonListView.tsx`), truyền `tabs={STUDENT_TABS}` (`Tất cả`, `Đang học`, `Bảo lưu`) vào `SegmentedTabs` (`src/shared/ui/commerce/CommercePrimitives.tsx`).
  - `SegmentedTabs` là wrapper mỏng bọc `SegmentedControl` (`src/shared/ui/SegmentedControl.tsx`) với `variant="surface"` (mặc định) và `accessibilityRole="button"`.
- **Vị trí trong `StackScreenLayout`**: Đặt ở đầu vùng nội dung (trong `ListHeaderComponent` của `FlatList` hoặc đầu `ScrollView` của `StackScreenLayout`), ngay phía trên hàng tìm kiếm (`AdminSearchField` + `AdminAddIconButton`).
- **Style & token chi tiết (`SegmentedControl.tsx`, `variant="surface"` mặc định)**:
  - **Khung bọc (`root`)**: `width: "100%"`, `minHeight: 52`, `flexDirection: "row"`, `gap: 4`, `padding: 4`, `borderRadius: radii.pill`, `backgroundColor: Colors.light.backgroundElement`, `...effects.soft`, `marginVertical: 10`, `accessibilityRole="tablist"`.
  - **Từng tab (`item`)**: `flex: 1`, `minHeight: 36`, `alignItems: "center"`, `justifyContent: "center"`, `borderRadius: radii.pill`, `paddingHorizontal: 12`; khi nhấn (`pressed`) giảm `opacity: 0.75`.
  - **Tab đang chọn (`surfaceItemSelected`)**: `backgroundColor: Colors.light.surface`, `...effects.soft`.
  - **Kiểu chữ**: `ThemedText type="featureLabel"`; chưa chọn dùng `Colors.light.textSecondary` (`surfaceText`), đang chọn dùng `Colors.light.primary` (`surfaceTextSelected`).
  - **Biến thể `variant="primary"`** (khi cần các pill tách rời): `root` bỏ nền/shadow (`gap: 8`, `padding: 0`, `backgroundColor: "transparent"`), `primaryItem` dùng `minHeight: 44`, `paddingHorizontal: 14`, nền `Colors.light.backgroundElement`; khi chọn đổi nền `Colors.light.primary` và chữ `Colors.light.surface`.

### Quy ước bộ lọc (tham chiếu màn "Điểm danh" / "Chấm công" — `HistoryFilterContent.tsx` & `MultiSelectFilterContent.tsx`)
- **Vị trí icon**: Icon bộ lọc đặt trên header của `StackScreenLayout` (qua `rightContent` / `HeaderActionButton`).
- **Nội dung & kiểu chữ trong sheet lọc**: Mở bằng `BottomSheetWindow` (không gắn `heightRatio`), nội dung dùng `MultiSelectFilterContent` (chia nhóm theo `ThemedText type="featureLabel"`, các lựa chọn dùng `AdminChip` kèm nút chọn tất cả / xóa chọn), và `footer` dùng `FilterSheetActions` (2 nút Đặt lại / Áp dụng).

### Quy ước luồng nhiều bước (`StepFlow`, tham chiếu `ClassSessionCreateScreen.tsx`)
- **Bắt buộc tái sử dụng** `StepFlow` (`src/shared/ui/StepFlow/`) cho mọi màn hình hoặc sheet có quy trình nhập liệu/xác nhận nhiều bước **cần thanh tiến trình theo chặng (`1 - 2 - 3...`)** thay vì tự dựng stepper và nút điều hướng rời rạc (các sheet picker/form 2 nhịp đơn giản không cần stepper vẫn có thể dùng `BottomSheetWindow` + `footer` như bình thường).
- **Vị trí đặt**: `StepFlow` là khối nội dung, **không phải screen layout** — đặt trực tiếp bên trong `children` của `StackScreenLayout`, `BottomTabScreenLayout` hoặc `BottomSheetWindow`:
  - Trên `StackScreenLayout`, đặt `flexGrow: 1` trên `contentContainerStyle` để `FloatingActionBar` bám sát đáy khi nội dung bước ngắn.
  - Trên `BottomTabScreenLayout`, layout đã tự cộng `BOTTOM_TAB_SPACE` vào `paddingBottom`, nên không cộng thêm khoảng đệm lớn ở caller để tránh dư khoảng trống dưới nút.
  - Lưu ý: vì dùng `FloatingActionBar` ở chế độ `inline` bên trong `ScrollView`, thanh nút sẽ cuộn theo nội dung chứ không dính trên bàn phím nếu bước có nhiều ô nhập liệu.
- **Khai báo `steps`**: Truyền mảng `{ key, label, content, canProceed?, revisionKey?, onBeforeNext? }`. Các bước có dữ liệu đầu vào ảnh hưởng đến bước kế tiếp nên truyền `revisionKey` để khi người dùng quay lại thay đổi dữ liệu, màu các bước phía sau tự reset về trạng thái `default`.
- **Thanh tiến trình (`StepIndicator`)**: Luôn giữ nguyên chữ số `1, 2, 3...` và chỉ đổi màu theo 3 trạng thái (`active`, `completed`, `default`); cho phép chạm vào các bước đã đi qua để quay lại nhanh (`allowStepPressBack={true}` mặc định).
- **Thanh hành động (`FloatingActionBar`)**: Tự động render `Tiếp theo` ở bước 1; `Quay lại` + `Tiếp theo` ở các bước giữa; `Quay lại` + `Lưu` ở bước cuối.
- **Xác nhận & gọi API (`ConfirmationDialog`)**: Nhấn `Lưu` ở bước cuối sẽ mở `ConfirmationDialog` trước khi gọi `onSubmit`. Nếu `onSubmit` trả lỗi, dialog **giữ mở** kèm thông báo lỗi để người dùng thử lại hoặc bấm `Hủy` sửa thông tin. Khi nhúng `StepFlow` vào `BottomSheetWindow`, bắt buộc truyền `confirmationPresentation="inline"` để không tạo `Modal` lồng `Modal`.
- Form ngắn dùng `KeyboardAvoidingView`, form dài dùng `KeyboardAwareScrollView`, chat dùng `KeyboardStickyView`; mỗi vùng chỉ dùng một cơ chế keyboard layout chính.

### Quy ước hàng điều hướng (`NavigationMenu` & `NavigationMenuItem`, tham chiếu `PersonDetailScreen.tsx`)
- Mọi dòng chuyển hướng sang màn hình con (như `"Khóa học tham gia"`, `"Lịch sử tập luyện"`, `"Tài khoản người dùng"`, `"Danh sách ghi danh"`, `"Nội dung đã đăng"`) **bắt buộc tái sử dụng** `NavigationMenu` và `NavigationMenuItem` từ `@/shared/ui/NavigationMenu` (truyền `icon`, `title`, tùy chọn `count` / `subtitle`, `onPress`) thay vì tự viết `Pressable` card cục bộ.
- Khi dùng `NavigationMenu` + `NavigationMenuItem` (kể cả khi bật `iconBox`), nền hộp icon giữ màu nhấn đỏ nhạt như hiện tại và **icon bên trong mặc định dùng màu đỏ chủ đạo `Colors.light.primary`** (`#D71113`) từ `@/theme`.

### Quy ước biểu đồ dữ liệu thực và trục tự động (tham chiếu “Tăng trưởng lượt xem” — `ContentGrowthLineChart`)

- **Nguồn dữ liệu**: Dùng dữ liệu API/lịch sử đồng bộ thực tế qua query của feature. Không dùng điểm mock, tự thêm điểm 0, nội suy hoặc tăng số liệu để biểu đồ trông đẹp hơn. Giữ nguyên thứ tự lịch sử do luồng dữ liệu cung cấp.
- **Phân chia trách nhiệm**: Hàm thuần tính thang đo nằm trong `domain/` của feature; component chỉ nhận dữ liệu và vẽ. Tham chiếu `src/features/marketing/domain/contentGrowthScale.ts` và `src/features/marketing/components/MarketingCharts.tsx`. Tái sử dụng thuật toán hiện có khi cùng loại dữ liệu; chỉ đưa lên shared khi thực sự có nhiều feature dùng.
- **Trục dọc cho số đếm không âm**: Bắt đầu từ **0**, tính từ tập điểm hợp lệ đang hiển thị; không ép mức tối đa cố định như 20.000 khi số liệu chỉ là 3 hoặc 11. Nhãn, đường lưới và tọa độ đường/chấm phải dùng **cùng một kết quả thang đo**.

Thuật toán mặc định cho lượt xem và các số đếm tương tự:

1. Bỏ qua giá trị `null`, âm, `NaN` hoặc vô cực; không chuyển dữ liệu thiếu thành 0. Lấy `M` là giá trị lớn nhất của các điểm hợp lệ.
2. Khi `M > 0`, dành khoảng trống phía trên: `target = M × 1,1`; bước sơ bộ `rawStep = max(1, target / 4)`.
3. Chọn bước nhỏ nhất **không nhỏ hơn `rawStep`**, thuộc dãy `1; 2; 2,5; 5; 10 × 10ⁿ` và có giá trị nguyên. Bước nhỏ nhất là **1**; bỏ qua ứng viên tạo nhãn số đếm lẻ.
4. Tính `axisMax = ceil(target / step) × step`, sinh nhãn `0, step, 2 × step, …, axisMax`. Đỉnh trục phải lớn hơn `M`; không cắt giá trị thực vì dùng trục cố định.
5. Khi tất cả điểm hợp lệ đều bằng 0, dùng trục `0, 1, 2, 3, 4`. Không có điểm hợp lệ thì hiện trạng thái “Chưa có dữ liệu”, không vẽ dữ liệu giả. Chỉ có một điểm hợp lệ thì vẽ chấm, không vẽ đường nối.

| Chuỗi dữ liệu thực | Nhãn trục dọc |
|---|---|
| `0 → 3 → 11` | `0, 5, 10, 15` |
| `0 → 30 → 110` | `0, 50, 100, 150` |
| `0 → 300 → 1.100` | `0, 500, 1.000, 1.500` |
| `0 → 0` | `0, 1, 2, 3, 4` |

- **Nhãn và layout**: Số đếm hiển thị số nguyên theo `vi-VN`, dùng dấu chấm phân cách hàng nghìn (`1.000`, `1.500`), không mặc định dùng nhãn `N`. Lề trái phải đủ theo độ dài nhãn để tránh cắt chữ; kích thước biểu đồ thích ứng với viewport và dùng token giao diện hiện có.
- **Kiểm chứng bắt buộc khi thêm/sửa thuật toán**: Test các ví dụ trên, dữ liệu rỗng/không hợp lệ, một điểm, toàn 0, biên đổi bước và giá trị vượt 20.000. Kiểm tra nhãn tăng đều, là số nguyên, đỉnh trục lớn hơn giá trị lớn nhất; test component xác nhận tọa độ chấm/đường khớp trục và không tạo thêm điểm. Chạy test liên quan và typecheck.
- Quy tắc này là mặc định cho **biểu đồ số đếm không âm**; biểu đồ phần trăm, giá trị có thể âm hoặc có miền cố định theo nghiệp vụ phải có thang đo phù hợp với đơn vị đó, không áp dụng máy móc công thức lượt xem.

## Gate review

- Typecheck, lint và test liên quan phải pass.
- Android/iOS giữ navigation, permission và capability contract cũ.
- Query/cache logic nằm trong feature sở hữu; screen không gọi API client trực tiếp.
- Không còn import path cũ hoặc implementation trùng lặp.
