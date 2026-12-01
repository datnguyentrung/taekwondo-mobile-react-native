# TaekLink — TBot Generative UI Mobile

Bản thay thế thư mục `generative-ui` cho React Native/Expo, dựa trên ZIP gốc gồm `types.ts`, `a2ui-adapter.ts`, `DynamicUiRenderer.tsx`. Không phải toàn bộ project mobile.

## 1. Cài đặt

1. Sao lưu thư mục cũ hoặc tạo branch Git. Giải nén ZIP, thay **toàn bộ** thư mục `generative-ui` cũ bằng thư mục mới (giữ đúng đường dẫn import hiện tại).
2. Nếu dự án chưa có SVG, cài dependency theo Expo SDK:

   ```powershell
   npx expo install react-native-svg
   ```

   `zod` đã được dùng trong ZIP gốc, giữ nguyên phiên bản tương thích hiện tại. Các phần còn lại dùng React, React Native và API chuẩn JavaScript. Không cần thêm thư viện markdown/date picker để dùng các renderer mặc định.
3. Chạy kiểm tra trong root mobile: `npx tsc --noEmit` và lint theo script có sẵn. Nếu dev build chưa chứa SVG native module, rebuild development client.

Interface cũ giữ nguyên:

```tsx
<DynamicUiRenderer
  messages={messages}
  messageId={messageId}
  onInteraction={handleInteraction}
/>
```

Các prop bổ sung đều tùy chọn: `theme`, `capabilities`, `stateStore`.

## 2. Layout chatbot cần chỉnh bên ngoài ZIP

File nguồn Chatbot Message, Markdown Renderer của chat và chat input không có trong ZIP gốc, nên không thể thay chúng trực tiếp. Để thấy full width, cần sửa parent AssistantMessage trước hoặc cùng lúc khi tích hợp:

- Chat list: padding ngang 16 dp, không áp dụng thêm padding ngang ở A2UI root.
- User message: bubble đỏ, căn phải, maxWidth 85%.
- Assistant message: width 100%, backgroundColor transparent, bỏ maxWidth 74% và padding bubble. Đặt avatar + tên TBot trên một hàng phía trên, không để avatar chiếm cột bên trái toàn bộ nội dung.
- Markdown body: fontSize 16, lineHeight 25; heading 18–22, khoảng cách đoạn 10–12.
- Khoảng cách giữa các message 24–28, các A2UI surface 16. Không bọc toàn bộ A2UI trong card/bubble xám.
- Một vùng cuộn dọc cho chat; table/chart/carousel/code tự quản lý scroll ngang.

Ví dụ cấu trúc minh họa (không phải tên component thật trong project):

```tsx
<View style={{width: '100%', minWidth: 0, gap: 12}}>
  <AssistantHeader />
  <MarkdownRenderer />
  <DynamicUiRenderer messages={messages} messageId={messageId}
    onInteraction={handleInteraction} />
</View>
```

## 3. Theme và integration

Theme mặc định light/dark theo hệ điều hành; màu đỏ dự phòng #C91624, text 16/25, card viền mảnh radius 14, touch target đa số 48 dp. Nếu TaekLink dùng theme riêng, truyền semantic tokens từ theme thật qua prop `theme`, ví dụ `{ primary: actualPrimary, text: actualText, surface: actualSurface, dark: isDark }`; nên cung cấp toàn bộ token tương ứng với theme đang dùng nếu app ép light/dark khác hệ điều hành. Không có file `@/theme` hay `ThemedText` trong ZIP để xác minh các token đó.

`capabilities` cho phép dùng chung renderer Markdown chính của chat và gắn các module có sẵn, tránh import native module chưa cài:

```tsx
// Các hàm dưới là hàm do project mobile cung cấp, không nằm trong ZIP.
const capabilities = {
  renderMarkdown: (text: string) => <ExistingMarkdownRenderer text={text} />,
  pickFile: async ({kind, node}) => existingPickAndUpload(kind, node),
  renderVideo: node => <ExistingVideoPlayer node={node} />,
  renderAudio: node => <ExistingAudioPlayer node={node} />,
  renderMap: node => <ExistingMap node={node} />,
};
```

`pickFile` trả về `UiValue` phù hợp với backend sau khi người dùng thực sự chọn/tải file, hoặc `undefined` khi hủy. Không coi URI cục bộ là file đã upload. Thiếu capability thì upload bị vô hiệu hóa; video/audio/map chỉ cung cấp mở URL hợp lệ (nếu có) và thông báo giới hạn, không giả lập playback/map. Markdown mặc định hỗ trợ cú pháp phổ biến, không phải parser CommonMark/GFM hoàn chỉnh; nên tái sử dụng Markdown renderer chuẩn của app.

State nhập liệu mặc định giữ trong từng surface khi đang mount. Nếu chat list virtualization làm unmount message, tạo store riêng theo phiên chat bằng `useMemo(() => createDraftStore(), [sessionId])` và truyền `stateStore={store}`. Xóa store khi đổi phiên, tenant, logout; không lưu persistent dữ liệu form nhạy cảm nếu chưa có yêu cầu. Store có giới hạn số surface và không lưu UI phụ như tab đang mở.

## 4. Schema và contract

Giữ nguyên 66 component ID, `UiNode`, `UiMessage`, `InteractionEvent`, catalog ID `/v2/catalog.json`, wire version `1.0` và root ID `root`. Adapter xử lý `@path` theo JSON Pointer, giới hạn độ sâu/circular ref và không xóa data props chỉ vì field trước đó có children. `items`/`fields` dạng toàn bộ ID hợp lệ được coi là children tương tự giao thức cũ; các trường hợp hỗn hợp cần catalog để định nghĩa chính xác.

ZIP gốc không có catalog chi tiết, payload fixture hoặc backend; props như `options`, `rows`, `columns`, `series`, `name`, `required`, `value`, `defaultValue`, `children` được xử lý theo quy ước phổ biến và những gì file gốc hỗ trợ. Đối chiếu từng component với catalog thật trước production, nhất là form step, upload response, action metadata theo từng event, chart series, date range shape và option value kiểu số. Hiện form mặc định gửi object theo `name`/`fieldName`/ID; number_input chuyển thành số khi submit. Thay đổi text mặc định chỉ giữ local state; để dispatch từng lần thay đổi phải khai báo `dispatchOnChange: true`. Không tự động gửi request khi hydrate.

### Table payload khuyến nghị

```json
{
  "id": "fees",
  "component": "data_table",
  "columns": [
    {"key":"className","label":"Lớp học","minWidth":140},
    {"key":"durationMonths","label":"Tháng","width":92,"align":"right"},
    {"key":"finalPrice","label":"Học phí","format":"currency","currency":"VND","minWidth":120}
  ],
  "rows": {"@path":"/plans"}
}
```

Bảng xác định chiều rộng từng cột, cùng width cho header/body, scroll ngang độc lập, hỗ trợ `hidden`, `width`, `minWidth`, `maxWidth`, `align`, `wrap`, `format` (`number`, `currency`, `percent`). Khi cần số tiền rất dài, khai báo `minWidth` phù hợp. Mobile không tự động ẩn ID/enum hoặc đổi label nghiệp vụ ngoài metadata `hidden`, vì có thể làm sai ý nghĩa dữ liệu. Backend cần chọn đúng cột và label tiếng Việt, đồng thời tránh trả Markdown lặp lại bảng.

## 5. File và kiểm thử

- `DynamicUiRenderer.tsx`: entry point, scope state, error boundary, interaction dispatch.
- `registry.ts`: ánh xạ đủ 66 component ID, không generic fallback cho các ID đã khai báo.
- `controls.tsx`: input, picker ngày/giờ dạng modal, chọn file qua capability, selection, form, action.
- `content.tsx`: layout, cards, carousel, tabs, accordion, Markdown, media.
- `visualizations.tsx`: 5 chart SVG, calendar và schedule.
- `table.tsx`, `table-model.ts`: bảng và logic cột/dữ liệu.
- `primitives.tsx`: theme, typography, button/card.
- `context.tsx`, `utils.ts`, `a2ui-adapter.ts`, `types.ts`: runtime, helpers, wire adapter, types.

Chạy `node <đường-dẫn>/generative-ui/checks/smoke.cjs` từ project có TypeScript và zod. Kết quả trong môi trường tạo ZIP: PASS 12 file TS/TSX transpile, registry/groups 66/66, column key mapping, hidden column, array row, currency, date validation, default values. SKIP adapter integration vì môi trường không có zod. Đây không phải full type-check hay test UI thiết bị. Cần chạy type-check/lint thật, đối chiếu catalog và thử trên Android/iOS với width 320–430 dp, font scaling, scroll ngang bảng, form submit, dark mode và capabilities trước khi merge.
