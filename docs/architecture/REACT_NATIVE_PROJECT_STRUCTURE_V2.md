# React Native Project Structure v2

> Trạng thái: nguồn chuẩn hiện hành cho Expo SDK 58, React Native 0.88 và Expo Router 58.
>
> Bản v1 được giữ làm tài liệu lịch sử. Khi hai bản khác nhau, áp dụng v2.

## 1. Mục tiêu

V2 giữ nguyên nguyên tắc feature ownership của v1 và bổ sung ranh giới chạy Web bằng React Native Web.

Mỗi quyết định đặt file phải trả lời được:

1. Ai sở hữu hành vi này?
2. File cung cấp interface gì cho phần còn lại?
3. Phần nào phụ thuộc nền tảng?
4. Đổi chi tiết bên trong có buộc caller đổi theo không?

Không tách file theo số dòng. Tách khi file đang có từ hai trách nhiệm thay đổi độc lập trở lên.

## 2. Luồng phụ thuộc

```text
src/app
  -> src/routes/navigation
  -> src/features
  -> src/shared
  -> src/infrastructure
```

Quy tắc:

- `src/app` chỉ ánh xạ URL, đọc route params và gắn guard/layout.
- `src/routes/navigation` sở hữu navigation shell, permission guard và screen chrome dùng chung.
- `src/features/<feature>` sở hữu UI và hành vi nghiệp vụ.
- `src/shared` chỉ chứa code đã có nhiều chủ sở hữu độc lập.
- `src/infrastructure` cung cấp adapter kỹ thuật: HTTP, storage, database, MQTT, logging.
- Infrastructure không import screen hoặc component.
- Shared không import feature.
- Feature chỉ import public API của feature khác khi có hợp đồng nghiệp vụ rõ ràng. Không import private implementation để lấy tiện ích chung.

## 3. Cây thư mục chuẩn

```text
src/
├── app/                         # Expo Router entries và app composition
│   ├── _layout.tsx
│   ├── (auth)/
│   └── (app)/
│       ├── _layout.tsx
│       └── _layout.web.tsx
├── providers/                   # App composition and runtime providers
│   └── AppProviders.tsx
├── routes/
│   └── navigation/              # Stack/tab shell, guards, shared headers
├── features/
│   └── <feature>/
│       ├── api/                 # Transport DTO và endpoint client
│       ├── components/          # UI do feature sở hữu
│       ├── constants/           # Runtime values của feature
│       ├── domain/              # Model và pure business rules
│       ├── hooks/               # UI/business orchestration
│       ├── queries/             # Server state, mutation, cache policy
│       ├── screens/             # Screen composition
│       ├── services/            # Multi-step use case không thuộc UI
│       ├── store/               # Client state dài hạn
│       └── index.ts             # Public API có chủ đích
├── shared/
│   ├── ui/
│   ├── hooks/
│   ├── domain/
│   └── utils/
├── infrastructure/
│   ├── database/
│   │   ├── database.ts
│   │   └── database.web.ts
│   ├── storage/
│   │   ├── secureStorage.ts
│   │   └── secureStorage.web.ts
│   ├── http/
│   ├── mqtt/
│   └── query/
├── config/
└── theme/
```

Chỉ tạo subfolder khi có file thực. Feature nhỏ có thể bắt đầu bằng `screens/`, `api/` và `domain/`.

## 4. Ma trận trách nhiệm

| Vai trò | Được chứa | Không được chứa |
|---|---|---|
| `app/**/*.tsx` | Re-export screen, params, guard, route layout | API call, business rule, form lớn |
| `screens/` | State tương tác hiển thị, composition, navigation/toast callback | Transport call, cache mutation, thuật toán nghiệp vụ |
| `components/` | Render và interaction cục bộ | Quy trình nhiều bước, cache policy |
| `hooks/` | Điều phối state và use case phục vụ UI | JSX lớn, transport DTO công khai |
| `queries/` | Query key, API invocation, mutation, optimistic update, invalidation | Navigation và nội dung toast |
| `domain/` | Model nghiệp vụ, pure function, mapper không I/O | React, HTTP client, platform API |
| `api/` | DTO, request/response, endpoint client | View model, toast, navigation |
| `services/` | Use case nhiều endpoint hoặc policy có thể test độc lập | Screen state |
| `constants/` | Enum/const runtime | Interface/type thuần |
| `*.types.ts` | Type/interface thuần | Enum, lookup map, function |
| `shared/ui` | Primitive có nhiều feature sử dụng | Quy tắc của một feature |
| `infrastructure` | Adapter kỹ thuật và lifecycle | Quyết định nghiệp vụ |

## 5. Screen và data flow

Screen gọi hook của feature:

```text
Screen
  -> query/hook
     -> API adapter
     -> domain mapper/rule
  -> component
```

Screen được giữ callback để:

- mở/đóng sheet;
- cập nhật field đang nhập;
- điều hướng sau khi mutation thành công;
- hiển thị toast theo ngữ cảnh.

Query hook sở hữu:

- query key;
- gọi API;
- optimistic update và rollback;
- cache invalidation;
- hợp nhất DTO thành model/view model.

## 6. Type, DTO và runtime value

- DTO nằm trong `api/*.dto.ts` và chỉ mô tả wire contract.
- Domain model nằm trong feature sở hữu khái niệm.
- View model nằm trong `domain/*.types.ts` hoặc cạnh component nếu chỉ có một consumer.
- Navigation props nằm cạnh route/screen sở hữu route.
- Enum, label map và danh sách option là runtime value, đặt trong `constants/`.
- File `types.ts` không được khởi tạo giá trị runtime.

Nếu một type đang ở feature A nhưng feature B, C dùng vì khái niệm thật sự thuộc B, hãy chuyển type về B. Chỉ đưa vào `shared/domain` khi không feature nào là chủ sở hữu tự nhiên.

## 7. Shared phải được chứng minh

Promote code vào shared khi:

1. Có ít nhất hai feature độc lập dùng cùng semantics.
2. API không chứa tên hoặc policy của feature gốc.
3. Shared module không cần import ngược feature.

Ví dụ hiện tại: card bề mặt, form field, action button và segmented tabs dùng ở course, wallet, person, student nên thuộc `shared/ui/commerce/CommercePrimitives.tsx`.

Component như `CourseCatalogCard` vẫn thuộc domain course/commerce cho đến khi ownership được tách rõ; không promote chỉ vì nó dài.

## 8. Ranh giới Web và Native

### 8.1 Nguyên tắc

- Native là baseline hồi quy hiện tại.
- Web chỉ bật route đã được chỉ định và kiểm thử đầy đủ.
- Route chưa hỗ trợ phải hiển thị trạng thái rõ ràng.
- Business rules, DTO, domain types và MQTT WebSocket được dùng chung.
- Native module phải nằm sau adapter platform.

### 8.2 Chọn adapter

Dùng suffix khi implementation khác nhưng contract giống nhau:

```text
secureStorage.ts             # native/default
secureStorage.web.ts         # sessionStorage
database.ts                  # expo-sqlite
database.web.ts              # no-op/unavailable adapter
```

Dùng `.native.ts` khi cả iOS và Android dùng chung implementation riêng. Dùng `.ios.ts` hoặc `.android.ts` khi thực sự khác.

Trong `src/app`, luôn giữ file generic bên cạnh file platform theo yêu cầu của Expo Router. Ví dụ `_layout.tsx` và `_layout.web.tsx`.

Không rải `Platform.OS` quanh feature để né import native. Tạo seam tại nơi capability đi vào hệ thống.

### 8.3 Bootstrap

`src/app/providers/AppProviders.tsx` là composition root. Provider được phép gọi adapter qua contract chung. Adapter Web không được import package chỉ chạy Native.

Các capability Web chưa dùng không được khởi tạo chỉ để đạt parity giả.

### 8.4 Routing và build

- `web.output` là `single`.
- Hosting phải rewrite URL ứng dụng về `/index.html`.
- Netlify-compatible rewrite nằm tại `public/_redirects`.
- Hosting khác phải cấu hình quy tắc tương đương.
- Route động không cần pre-generate trong chế độ `single`.
- Khi bật một màn hình Web, cập nhật `src/app/(app)/_layout.web.tsx` hoặc route platform entry tương ứng và thêm browser smoke test.

## 9. MQTT dùng chung

Feature chỉ phụ thuộc interface subscribe/publish/connect. Infrastructure MQTT chấp nhận URL `ws://` hoặc `wss://` cho Web và Native.

Không đưa broker-specific topic parsing vào component. Đặt message mapping trong domain/service của feature tiêu thụ.

Mỗi subscription phải:

- trả về hàm unsubscribe;
- cleanup khi component unmount hoặc identity đổi;
- có test cho reconnect và duplicate subscription khi use case cần.

## 10. Import rules

- Dùng alias `@/` khi đi qua boundary hoặc khi relative path vượt feature.
- Trong cùng submodule, relative import ngắn được chấp nhận.
- Không import từ `src/app`.
- Không import deep private path của feature khác nếu feature đã có public API phù hợp.
- Tránh barrel tổng hợp toàn bộ feature; export contract nhỏ, có chủ đích.
- Type-only dependency phải dùng `import type`.

## 11. Checklist di chuyển file

1. Xác định owner đích và interface giữ nguyên.
2. Tìm toàn bộ caller và test bằng CodeGraph.
3. Di chuyển implementation, không tạo bản sao.
4. Cập nhật import và public API trong cùng thay đổi.
5. Tách runtime value khỏi type-only file nếu đang trộn.
6. Đặt API/cache logic vào query hook; đặt pure rule vào domain.
7. Kiểm tra route entry vẫn mỏng và permission guard không đổi.
8. Chạy typecheck, lint và test liên quan.
9. Nếu chạm platform boundary, chạy Web export và Native regression phù hợp.
10. Ghi quyết định giữ nguyên nếu file dài nhưng chỉ có một trách nhiệm.

## 12. Gate review

Một thay đổi cấu trúc chỉ hoàn tất khi:

- Không còn import tới path cũ.
- Không còn implementation tương thích trùng lặp.
- Android/iOS giữ contract và navigation cũ.
- Web bundle không kéo native-only module qua bootstrap.
- Query keys và invalidation nằm cùng feature.
- Screen không gọi API client trực tiếp.
- Tài liệu audit ghi rõ file đã sửa và file được giữ.

## 13. Ví dụ Web tương lai

Scoreboard và Match Operator chỉ là ví dụ placement:

```text
features/match-operator/
├── domain/
│   ├── match.types.ts
│   └── calculateScore.ts
├── queries/
│   └── useMatchSubscription.ts
├── screens/
│   ├── MatchOperatorScreen.tsx
│   └── MatchOperatorScreen.web.tsx   # chỉ khi composition khác
└── services/
    └── matchMessageMapper.ts
```

Không tạo feature, route hoặc folder này trước khi có yêu cầu sản phẩm.

## 14. Canonical Stack Screen UI Rules

Hai rule dưới đây là hợp đồng UI bắt buộc cho màn hình dùng `StackScreenLayout`. Chúng lấy `CourseCatalogScreen` và `AdminCourseDetailScreen` làm mẫu chuẩn hiện hành. Chỉ thay đổi data flow, permission, labels và route; không tạo lại spacing, footer hay action style cục bộ.

### 14.1 List screen: mode → search + create → list

Áp dụng cho màn quản lý/danh sách có lọc theo trạng thái hoặc mode, ví dụ Khóa học, Gói học, Học viên, Huấn luyện viên, Vai trò & quyền, Chức vụ và Người dùng.

Thứ tự children của `StackScreenLayout` luôn là:

```text
1. Segmented mode selector
2. Search field + optional create (+) button trong cùng một hàng
3. Loading / empty / filtered-empty / list content
```

`StackScreenLayout` chỉ sở hữu header, vùng scroll và chrome dùng chung; không sở hữu padding content của feature. Content root trực tiếp của screen phải tự sở hữu padding bằng `paddingVertical` và `paddingHorizontal`. Không đặt các padding này vào `StackScreenLayout`. `gap` giữa các children trực tiếp vẫn là spacing chung của layout; khoảng cách nội bộ content thuộc về screen.

Với screen dùng `ScrollView` mặc định, bọc toàn bộ content trong một `View` root:

```tsx
<StackScreenLayout title="Tên màn hình">
  <View style={styles.content}>
    {/* screen content */}
  </View>
</StackScreenLayout>

const styles = StyleSheet.create({
  content: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    gap: 20,
  },
});
```

Với screen dùng `FlatList`/`SectionList` làm scroll owner, đặt spacing trong `contentContainerStyle` của list thay cho wrapper `View` để không tạo scroll lồng nhau.

Yêu cầu composition:

- Dùng `SegmentedTabs` / `SegmentedControl` shared cho mode selector. Không tạo chip row hay tab style riêng để mô phỏng segmented control.
- Thanh search và nút `+` là một row, căn đáy, `gap: 12`. Input `flex: 1`; nút tạo `48x48`, dùng `radii.md`, `Colors.light.primary`, icon `Plus` 22px, `hitSlop: 8`, pressed opacity `0.82` và scale `0.97`.
- Search phải là `TextInput` có `value` và `onChangeText`; placeholder không được đưa vào `value`, không dùng `editable={false}` cho search thực. Dùng `returnKeyType="search"`, màu placeholder semantic và accessibility label rõ nghĩa.
- Mode selector và search row phải cách nhau 20px từ content root của screen; search row và loading/empty/list cũng cách 20px. Không thêm margin ngẫu nhiên giữa từng child để bù spacing.
- Nút `+` chỉ render khi caller có quyền tạo và phải mở luồng tạo thực (thường là `BottomSheetWindow`); không render nút không có hành động. Khi không có quyền, search field vẫn chiếm toàn bộ chiều rộng.
- Feature giữ query key, debounce/filter, permission và route. Shared UI không biết endpoint hay business status của feature.

Không import `CourseCatalogSearchField` từ feature Khóa học vào feature khác. Nếu nhiều feature cần cùng toolbar, promote một primitive không chứa thuật ngữ nghiệp vụ vào `src/shared/ui`; nếu chưa promote, tái tạo composition đúng contract trên bằng primitives shared.

### 14.2 Detail screen: floating actions via `FloatingActionBar`

Áp dụng cho stack/detail screen có hành động chính ở đáy, ví dụ Chi tiết Khóa học, Chi tiết Gói học, Chi tiết lịch hoặc detail CRUD tương đương.

`StackScreenLayout.floatingContent` phải nhận `FloatingActionBar` hoặc feature-local adapter chỉ cấu hình `FloatingActionBar` (ví dụ `CourseActionButtons`). Không dựng `View` footer, `AdminButton` row, safe-area padding hoặc nền mờ riêng trong screen.

Canonical order/action shape:

```text
Edit (outline, flex 1) → primary business action (primary, flex 1.3) → optional delete icon
```

- Nút sửa là `outline`; action nghiệp vụ chính là `primary`; label, route và permission thuộc feature.
- Action xoá, khi được phép, là icon-only `Trash6`: `label: ""`, accessibility label có nghĩa, variant `ghost`, `44x44`, không border/nền, icon 30px dùng `Colors.light.error`. Không hiển thị chữ xoá ở footer.
- `FloatingActionBar` sở hữu nền bán trong suốt, horizontal padding, gap, pressed feedback và bottom safe-area. Không hard-code các giá trị này tại màn detail.
- Detail có floating footer phải tăng `paddingBottom` content đủ để phần cuối không bị footer che (canonical minimum `128`; tăng thêm chỉ khi action bar/UX thực sự cần).
- Xoá là destructive flow bắt buộc: mở `ConfirmationDialog`, sau xác nhận gọi mutation/API của feature, hiển thị `CancellableLoadingOverlay` trong lúc request, hỗ trợ abort qua `AbortController`/`AbortSignal` khi API hỗ trợ, hiển thị toast thành công/lỗi, invalidation cache và điều hướng sau thành công. Khi mutation pending, disable action xoá.
- Feature-local adapter được tạo khi labels, permission hoặc mutation contract mang nghĩa nghiệp vụ. Chỉ promote vào `src/shared/ui` khi có ít nhất hai feature dùng cùng semantics, theo rule Shared ở mục 7.

### 14.3 Bottom sheet stack: sheet mới phủ sheet cũ

Khi một thao tác trong `BottomSheetWindow` mở flow mới, sheet mới phải được bật/render trước khi sheet cũ bị ẩn hoặc hủy. Sheet mới được render sau sheet cũ trong JSX để native `Modal` nằm trên cùng.

Quy tắc chiều cao:

- Khi không mở bàn phím, không truyền `heightRatio`: sheet tự co theo chiều cao nội dung trong khoảng **30%–80%** chiều cao viewport. Chỉ truyền `heightRatio` khi flow cần chiều cao cố định; giá trị được giới hạn trong khoảng 25%–80% viewport.
- Khi bàn phím mở ở sheet có vùng cuộn, `BottomSheetWindow` mới mở rộng tới **100% chiều cao vùng Safe Area**. `KeyboardAwareScrollView` là cơ chế keyboard handling chính (`mode="insets"`), tự đưa ô đang focus vào vùng nhìn thấy và không đẩy toàn bộ layout.
- Không tự đo, hardcode hoặc đẩy theo chiều cao bàn phím tại screen. Safe Area chỉ được tính một lần ở `BottomSheetWindow`.

- Sheet cũ vẫn visible khi mở sheet mới.
- Sheet mới phải có nút `Hủy`/close; khi hủy chỉ đóng sheet mới và quay lại sheet cũ.
- Chỉ đóng sheet cũ sau khi flow mới hoàn tất thành công hoặc người dùng xác nhận rời flow.
- Không dùng `setTimeout` để giả lập stack; mỗi sheet tự sở hữu `onClose`, loading, error và cleanup.

Checklist review cho hai family này:

1. Không có local copy của segmented/search-plus/floating footer styling.
2. `StackScreenLayout` được dùng cho header, scroll và gap giữa các children trực tiếp; content root của feature sở hữu padding nội bộ, còn feature cung cấp content và business callbacks.
3. Accessibility state, disabled/loading/empty/error và permission guard được giữ nguyên.
4. Typecheck và test của feature/action destructive liên quan phải pass.

## 15. Mobile List Pagination Rule

Mọi màn hình hiển thị dữ liệu từ API trả `PageResponse<T>` phải dùng Infinite Scroll. Rule này áp dụng cho list screen và search result có thể lớn; không áp dụng cho catalog cấu hình nhỏ, dữ liệu local hoặc endpoint không phân trang.

- Dùng `useInfinitePageQuery` trong `src/infrastructure/query`; feature giữ query key, API adapter, mapper và item renderer của mình. Screen không gọi API client trực tiếp.
- Mặc định: `page=0`, `size=30`, `onEndReachedThreshold=0.7`, debounce search `400ms`, tự prefetch tối đa hai trang khi nội dung chưa đủ chiều cao viewport.
- Query key phải chứa toàn bộ filter/search/sort gửi tới server. Khi giá trị thay đổi, list bắt đầu lại tại page 0; request cũ phải có thể bị hủy qua `AbortSignal`.
- Dữ liệu các page được append, dedupe theo ID ổn định và không dùng index làm `keyExtractor`. Không reset `FlatList` khi append.
- Chỉ tải trang sau khi `hasNextPage=true` và chưa có load-more đang chạy. Không tăng page trước khi request thành công. Lỗi tải thêm phải giữ list hiện tại và có nút retry cho đúng page lỗi.
- Pull-to-refresh thay toàn bộ cache bằng page 0 mới. Phân biệt initial loading, refresh, load-more loading và load-more error.
- List lớn dùng `FlatList` hoặc `SectionList`; không dùng `ScrollView` kết hợp `map`. Với `StackScreenLayout`, đặt `scrollEnabled={false}` để list sở hữu scroll/refresh.
- Optimistic mutation trên list vô hạn phải cập nhật tất cả `InfiniteData.pages`, hoặc rollback snapshot đầy đủ khi thất bại.

## 16. Keyboard Handling Rules

Áp dụng cơ chế Keyboard Handling phù hợp với từng loại màn hình trong ứng dụng React Native.

### 16.1 Màn đăng nhập và form ngắn

- Sử dụng `KeyboardAvoidingView` làm cơ chế điều chỉnh layout chính.
- Kết hợp `KeyboardInsets` khi cần thiết.
- Chỉ đẩy hoặc thu nhỏ layout vừa đủ để bàn phím không che khuất ô nhập liệu.
- Không làm thay đổi bố cục màn hình quá mức cần thiết.

### 16.2 Màn form dài, nhiều ô nhập liệu

- Sử dụng `KeyboardAwareScrollView` làm cơ chế chính.
- Kết hợp `KeyboardInsets` để xử lý khoảng trống phía dưới.
- Sử dụng `KeyboardTracking` khi cần đồng bộ chuyển động với bàn phím.
- Tự động cuộn đến ô nhập liệu đang được focus với khoảng cách vừa đủ.
- Ưu tiên cuộn nội dung thay vì đẩy toàn bộ màn hình lên.
- Đảm bảo hoạt động chính xác khi chuyển focus giữa các ô nhập liệu.

### 16.3 Màn chatbot và nhắn tin

- Sử dụng `KeyboardStickyView` cho thanh nhập tin nhắn.
- Kết hợp `KeyboardTracking` để đồng bộ chuyển động với bàn phím.
- Sử dụng `KeyboardInsets` để xử lý khoảng cách và Safe Area.
- Thanh nhập liệu phải luôn bám sát mép trên bàn phím.
- Chuyển động mở, đóng bàn phím phải mượt mà và đồng bộ.
- Vùng hiển thị tin nhắn phải thích ứng với không gian còn lại, không bị bàn phím che khuất.

### 16.4 Nguyên tắc bắt buộc

- Chỉ sử dụng một cơ chế điều chỉnh layout chính cho mỗi vùng giao diện.
- Không kết hợp chồng chéo các cơ chế có cùng trách nhiệm.
- Không hardcode chiều cao bàn phím hoặc khoảng cách đẩy layout.
- Không tính trùng Keyboard Insets và Safe Area Insets.
- Không gây giật layout, nhảy giao diện hoặc xuất hiện khoảng trắng dư thừa.
- Khôi phục layout chính xác khi đóng bàn phím.
- Đảm bảo hoạt động nhất quán trên cả iOS và Android.

## 17. Tài liệu liên quan

- [Báo cáo rà soát cấu trúc](./REACT_NATIVE_PROJECT_STRUCTURE_AUDIT.md)
- [Structure v1 — lưu tham chiếu](./REACT_NATIVE_PROJECT_STRUCTURE.md)
- [Expo platform modules](https://docs.expo.dev/router/advanced/platform-specific-modules/)
- [Expo web output](https://docs.expo.dev/guides/publishing-websites/)
