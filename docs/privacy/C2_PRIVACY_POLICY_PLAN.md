# Plan xử lý C2: Privacy Policy cho TaekLink

Cập nhật: 2026-12-24. **Giai đoạn 1: chờ duyệt nội dung. Chưa sửa code.**
Toàn văn: [PRIVACY_POLICY_vi_DRAFT.md](PRIVACY_POLICY_vi_DRAFT.md).

## 1. Thông tin đã xác nhận

| Mục | Quyết định |
| --- | --- |
| Nền tảng, địa chỉ | TaekLink; 40TT4C, KĐT Văn Quán, Hà Đông, Hà Nội. Không gọi TaekLink là công ty |
| Email quyền riêng tư | datnguyentrung.ptit@gmail.com (công bố trên trang) |
| Vai trò | Võ đường quản lý hồ sơ và mục đích nghiệp vụ; TaekLink vận hành nền tảng, tài khoản; phối hợp qua email |
| URL | `https://taeklink.vercel.app/privacy` |
| Trẻ em | Từ khoảng 6 tuổi; chỉ có Person, không có User riêng; phụ huynh quản lý qua UserPerson; chưa có consent điện tử/sinh trắc học |
| Xoá tài khoản | Tối đa 7 ngày; không xoá Person, gói học, số dư |
| Cam kết | Không bán dữ liệu, không quảng cáo bên thứ ba, giới hạn theo vai trò/tenant; không cam kết tuyệt đối |
| Luật | Việt Nam; thời hạn yêu cầu quyền theo luật |

## 2. Rà soát hạ tầng (đọc code, cấu hình; không xem dashboard production)

| Dịch vụ | Phân loại | Bằng chứng |
| --- | --- | --- |
| Render (Java) | Production, khu vực chưa rõ | Dockerfile ghi "trên Render" |
| Hugging Face Space (Python) | Production nhiều khả năng; region `us` | Workflow `sync.yml` đẩy nhánh `main`; CORS; metadata Space. `/docs` không phản hồi khi thử. `render.yaml` cũng tồn tại |
| Vercel | Production | `/support` trả 200 |
| Supabase (DB, Storage, Auth web) | Đang dùng; prod cần xác nhận | `.env` local: `ap-southeast-1`; một project cho cả web/Java/Python |
| Render Key Value | Cần xác nhận | `.env` local: `singapore-keyvalue.render.com` |
| CloudAMQP, Neo4j Aura | Cần xác nhận | Chỉ thấy ở `.env` local |
| Firebase | Production | Cấu hình mobile và Java. iOS chưa khởi tạo (C7); không có Analytics |
| Gemini, Cloudflare, Langfuse | Đang tích hợp; bật ở prod cần xác nhận | Key ở `.env` local; Clef mặc định `multi_label`; Langfuse `jp` |
| SMTP | Cần xác nhận nhà cung cấp | `SPRING_MAIL_HOST` không đặt ở local |
| Meta và mạng xã hội | Theo võ đường kết nối | Module marketing |
| localhost, devtunnels, IP LAN | Development | `.env`, CORS |
| Bytescale, Telegram | Không dùng, không đưa vào policy | Không thấy code gọi Bytescale; lệnh gửi Telegram bị comment |

Đã kiểm chứng trong code: chat khách xoá sau 30 ngày **kể từ khi tạo** (worker mỗi giờ); nháp nạp tiền xoá sau 7 ngày (scheduler hằng ngày); mật khẩu BCrypt; phân tách tenant bằng `app.tenant_id` và RLS (chưa kiểm tra role DB ở production có bỏ qua RLS không).

## 3. Ghi nhận nội bộ (không đưa vào policy)

**Nhà cung cấp**
- **Gemini API, điều khoản hiệu lực 23/03/2026** ([terms](https://ai.google.dev/gemini-api/terms)): cấm dùng trong ứng dụng hướng tới hoặc có khả năng được người dưới 18 tuổi truy cập. Trợ lý công khai trên web không chặn tuổi, app là về học viên trẻ em. Cần người làm pháp lý đánh giá; không đổi nhà cung cấp trong C2.
- Nếu production dùng quota miễn phí: Google được dùng nội dung để cải thiện sản phẩm, có người đọc, và yêu cầu không gửi dữ liệu cá nhân. Khi đó mục 7 của policy không đúng nếu không nói rõ.
- Bản trả phí: giữ prompt/kết quả 55 ngày để chống lạm dụng ([usage policies](https://ai.google.dev/gemini-api/docs/usage-policies)).
- [Cloudflare](https://developers.cloudflare.com/workers-ai/platform/privacy/): không huấn luyện, không lưu nội dung.
- [Langfuse](https://langfuse.com/docs/administration/data-retention): không tự xoá nếu không cấu hình (tính năng ở gói Pro/Enterprise). Chưa đọc DPA.
- [Supabase](https://supabase.com/docs/guides/platform/backups): sao lưu hằng ngày giữ 7/14/30 ngày theo gói; gói miễn phí không được nêu; không sao lưu file Storage.
- [Render](https://render.com/docs/logging): log 7/14/30 ngày theo gói.

**Sai lệch giữa hệ thống và cam kết** (thuộc C3, không sửa trong C2)
- `PythonAccountDeletionClient` bỏ qua im lặng khi thiếu `BACKEND_PYTHON_API`, yêu cầu vẫn thành `COMPLETED` dù chat còn.
- Màn xoá tài khoản ghi "xóa hoàn toàn", thực tế tài khoản được ẩn danh.
- `purgeExpiredReceipts()` không thấy nơi gọi.
- Trạng thái `EXCEPTION_REQUIRED` cần người xử lý để giữ hạn 7 ngày.

**Pháp luật Việt Nam** ([Luật 91/2025/QH15](https://luatvietnam.vn/dan-su/luat-bao-ve-du-lieu-ca-nhan-2025-so-91-2025-qh15-405135-d1.html), [NĐ 356/2025](https://yplawfirm.vn/van-ban/nghi-dinh-356-2025-nd-cp/); Luật đọc từ bản đăng lại; Điều 5 NĐ 356 đã đối chiếu bản Công báo)
- Điều 9: đồng ý theo từng mục đích, không gộp, im lặng không phải đồng ý. Điều 6 NĐ: phải báo trước dữ liệu là nhạy cảm (sinh trắc học thuộc Điều 4). Hiện chưa có cơ chế này.
- Điều 24: người đại diện thực hiện quyền của trẻ; từ 7 tuổi cần thêm đồng ý của trẻ khi công bố, tiết lộ đời tư.
- Điều 20, 21: hồ sơ đánh giá tác động chuyển dữ liệu xuyên biên giới (60 ngày từ lần chuyển đầu) và đánh giá tác động xử lý. Miễn trừ cho doanh nghiệp nhỏ, hộ kinh doanh không áp dụng cho bên trực tiếp xử lý dữ liệu nhạy cảm (Điều 38), và không nêu Điều 20.
- Thời hạn yêu cầu quyền: Điều 5 NĐ 356. Nghị định 392/2026 sửa một số điều khác của NĐ 356; theo nguồn thứ cấp không sửa Điều 5, chưa đọc toàn văn.

**Apple** ([Guidelines](https://developer.apple.com/app-store/review/guidelines/), 16/10/2026; phần 5.1 đọc qua bản tóm tắt): 5.1.1(i) link trong App Store Connect và trong app, nêu dữ liệu, mục đích, bên nhận bảo vệ tương đương, lưu giữ/xoá, rút đồng ý; (ii) phải xin đồng ý; 5.1.2(i) xin phép rõ ràng trước khi chia sẻ cho AI bên thứ ba. Policy chỉ đáp ứng (i).

## 4. Checklist trước khi công bố và submit

| Xong | ID | Việc | Ai |
| --- | --- | --- | --- |
| [ ] | B1 | Tên pháp lý của chủ thể chịu trách nhiệm (cá nhân, hộ kinh doanh hay công ty); MST/ĐKKD nếu có. Thêm vào mục 1 của policy | Chủ dự án |
| [ ] | B2 | Xác nhận điểm danh thủ công áp dụng thật ở võ đường; hoàn tất H2 (đồng ý AI bên thứ ba) | Chủ dự án, task H2 |
| [ ] | B3 | Gemini: điều khoản dưới 18 tuổi, loại quota ở production; điều khoản xử lý dữ liệu của từng nhà cung cấp. Khi đã xác nhận, thêm câu "bên nhận bảo vệ dữ liệu ở mức tương đương" (Apple 5.1.1(i) yêu cầu; hiện đã gỡ vì chưa kiểm chứng) | Chủ dự án, pháp lý |
| [ ] | B4 | Hồ sơ chuyển dữ liệu xuyên biên giới và đánh giá tác động (policy không còn nêu đã làm) | Chủ dự án, pháp lý |
| [ ] | B5 | Xác nhận trên dashboard: nơi chạy Java/Python và khu vực, Supabase, Redis, CloudAMQP, Neo4j, Langfuse, nhà cung cấp email | Chủ dự án |
| [ ] | B6 | Thời hạn: chat của User, CRM, hồ sơ yêu cầu xoá, log, trace Langfuse, sao lưu | Chủ dự án |
| [ ] | B7 | Kiểm chứng trên production: ảnh điểm danh không lưu; video camera web không gửi đi | Kỹ thuật |
| [ ] | B8 | C3 commit, deploy, cấu hình `BACKEND_PYTHON_API`, thử xoá thật | Task C3 |
| [ ] | B9 | C4 commit, deploy (migration V96) và thử trên thiết bị: mục 5 của policy mô tả hành vi của C4. Lưu ý: C4 coi hồ sơ **không có ngày sinh** là người lớn; C3 không xoá dữ liệu khuôn mặt; màn đồng ý khuôn mặt chưa có link Privacy Policy | Task C4 |
| [ ] | B10 | Kiểm tra DB production không có võ đường nào dùng đường dẫn `privacy` | Kỹ thuật |

**Công bố** (chỉ khi B1–B10 xong): cập nhật `TaekLink-web/src/features/legal/content/privacy-policy.vi.md`, đặt `PRIVACY_POLICY_PUBLISHED = true` và ngày hiệu lực trong `privacy.config.ts`, deploy Java và Web, mở URL ở cửa sổ ẩn danh, rồi mới phát hành bản mobile và nhập URL vào App Store Connect.

## 5. Đã triển khai (local, chưa commit, chưa deploy)

| Repo | Thay đổi |
| --- | --- |
| Web | `src/features/legal/` (nội dung markdown, parser, trang, test); route `/privacy`; link ở `LoginForm`; cờ chặn biên dịch `__PRIVACY_VISIBLE__` trong `vite.config.ts` |
| Java | Thêm `privacy` vào `TenantPathService.RESERVED_PATHS` |
| Mobile | `EXPO_PUBLIC_PRIVACY_POLICY_URL`, `openPrivacyPolicy`, link ở màn đăng nhập và menu tài khoản |

Chặn production: khi `PRIVACY_POLICY_PUBLISHED = false`, `npm run build` không đưa nội dung vào `dist`, không hiện link, `/privacy` trả trang 404. Bản staging: build với biến môi trường `VITE_PRIVACY_PREVIEW=true` (chỉ đặt cho Preview trên Vercel, không đặt cho Production). Test local mobile: đặt `EXPO_PUBLIC_PRIVACY_POLICY_URL` trỏ về web local hoặc preview.

Trang web dùng bản dựng từ dự thảo `PRIVACY_POLICY_vi_DRAFT.md` đã bỏ ghi chú nội bộ. Sửa nội dung thì sửa cả hai.

## 6. Tiêu chí nghiệm thu

- [ ] `/privacy` mở qua HTTPS ở cửa sổ ẩn danh (chỉ kiểm được sau khi công bố)
- [x] Đọc được ở 320px và desktop, sáng/tối; link đăng nhập web mở được bằng bàn phím
- [x] Không còn ký hiệu `[B#]` trên trang
- [ ] Link mobile mở đúng URL trên iOS thật; kiểm tra touch target và VoiceOver
- [x] Build production không chứa nội dung dự thảo
- [ ] URL nhập vào App Store Connect; App Privacy khớp policy
- [ ] C2 chỉ đóng khi URL đã live và C4, H2 xong

## 7. Ngoài phạm vi

Model InsightFace `buffalo_l` được công bố cho nghiên cứu phi thương mại; kiểm tra giấy phép trước khi phát hành thương mại.
