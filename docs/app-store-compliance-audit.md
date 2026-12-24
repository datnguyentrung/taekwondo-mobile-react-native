# Audit tuân thủ Apple App Store: TaekLink (iOS)

|               |                                                                                                                                                                                           |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ngày audit    | 2026-12-23                                                                                                                                                                                |
| Phạm vi       | Chỉ iOS. Nhánh `dev`, commit `69399e3` (working tree chỉ khác `skills-lock.json`)                                                                                                         |
| Phiên bản app | 2.0.0, bundle `com.dat.taekwondomobile`, Expo SDK 58, React Native 0.88                                                                                                                   |
| Đối chiếu     | [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) (cập nhật 16/10/2026), [Upcoming Requirements](https://developer.apple.com/news/upcoming-requirements/) |
| Phương pháp   | Đọc tĩnh source và cấu hình; `expo config --type introspect` để lấy Info.plist dự kiến. Không sửa code, không cài đặt, không build, không submit, không gọi backend                       |

## 1. Kết luận

**CHƯA THỂ SUBMIT.** Có 7 lỗi chặn phát hành (Critical). Nguy cơ bị từ chối gần như chắc chắn ở các nhóm: thiếu privacy policy, thiếu xoá tài khoản, dữ liệu giả hiển thị cho người dùng, và thu thập khuôn mặt không công bố. Ngoài ra, bản iOS build mới sẽ không khởi tạo Firebase (C7).

| Mức      | Số lượng | Ý nghĩa                                                |
| -------- | -------- | ------------------------------------------------------ |
| Critical | 7        | Chặn phát hành, phải sửa trước khi submit              |
| High     | 10       | Khả năng cao bị từ chối hoặc gây rủi ro lớn về dữ liệu |
| Medium   | 7        | Nên sửa trước khi submit                               |
| Low      | 9        | Dọn dẹp, xác nhận thêm                                 |

Độ tin cậy: **Xác nhận** = thấy trực tiếp trong code/cấu hình. **Cần kiểm chứng** = phụ thuộc backend, biến môi trường EAS, bản build hoặc App Store Connect, không thấy được từ repo.

### Bảng tổng hợp

| ID  | Finding                                                                  | Guideline                      | Độ tin cậy                                      |
| --- | ------------------------------------------------------------------------ | ------------------------------ | ----------------------------------------------- |
| C1  | Bản release có thể trỏ về `localhost` hoặc IP LAN                        | 2.1(a)                         | Cần kiểm chứng (env EAS)                        |
| C2  | Không có privacy policy trong app                                        | 5.1.1(i), (ii)                 | Xác nhận                                        |
| C3  | Không có xoá tài khoản trong app                                         | 5.1.1(v)                       | Xác nhận thiếu chức năng                        |
| C4  | Đăng ký khuôn mặt và điểm danh khuôn mặt không công bố, không xin đồng ý | 5.1.1(i)(ii), 5.1.2(i), 2.5.14 | Xác nhận (phía client)                          |
| C5  | Chi tiết "Khóa học của tôi" hiển thị dữ liệu giả                         | 2.1(a), 2.3.1                  | Đã sửa code/test (cần kiểm chứng thiết bị với dữ liệu thật) |
| C6  | Lịch sử điểm danh và điểm rèn luyện là dữ liệu giả                       | 2.1(a), 2.3.1                  | Đã sửa code/test (cần kiểm chứng thiết bị với dữ liệu thật) |
| C7  | Firebase không được khởi tạo trên iOS prebuild                           | 2.1(a)                         | Xác nhận (plugin); hậu quả lúc chạy cần build   |
| H1  | Hardcode mã học viên `VQ_00123`                                          | 2.1(a)                         | Đã sửa code/test (cần kiểm chứng thiết bị với dữ liệu thật) |
| H2  | Gửi nội dung cho AI mà không xin phép                                    | 5.1.2(i)                       | DEFERRED – FEATURE DISABLED |
| H3  | Nút "Báo cáo" tin nhắn AI là giả                                         | 1.2, 2.3.1                     | DEFERRED – FEATURE DISABLED |
| H4  | Không có kênh liên hệ hoạt động                                          | 1.5, 2.1(a)                    | Đã sửa trong app; còn thiếu Support URL công khai |
| H5  | Nút chết và màn hình "đang phát triển"                                   | 2.1(a)                         | Xác nhận                                        |
| H6  | Tắt toàn bộ App Transport Security                                       | 1.6, ATS                       | Xác nhận cấu hình                               |
| H7  | Push notification không hoạt động trên iOS                               | 2.1(a), 2.5.4                  | Xác nhận                                        |
| H8  | Purpose string sai hoặc thừa                                             | 5.1.1(ii), (iii)               | Xác nhận                                        |
| H9  | Chưa có tài khoản demo và Review Notes trong repo                        | 2.1(a)                         | Cần kiểm chứng                                  |
| H10 | Access token mạng xã hội được lưu ngoài thiết bị                         | 5.1.1(v)                       | Xác nhận luồng; cách áp dụng cần kiểm chứng     |

## 2. Critical

### C1. Bản release có thể trỏ về `localhost` hoặc IP LAN

- **Bằng chứng:** [env.ts:2-4](../src/config/env.ts) fallback `http://localhost:8080` và `:8000`. [eas.json](../eas.json) profile `production` không khai báo `env`/`environment`. `.env` bị gitignore, không có `.easignore`. Các URL đang bật trong `.env` đều là `http://` tới địa chỉ mạng nội bộ.
- **Lỗi phụ:** `env.ts` đọc `EXPO_PUBLIC_API_URL_PYTHON`, còn [app.config.ts:150-156](../app.config.ts) đọc `..._FOG` / `..._AGENT`.
- **Chưa kiểm tra được:** biến môi trường cấu hình trên EAS dashboard.
- **Tác động:** reviewer không đăng nhập được, bị từ chối 2.1.
- **Khắc phục:** khai báo URL HTTPS production cho `_JAVA` và `_PYTHON` trong môi trường EAS production; làm build fail nếu thiếu; thống nhất tên biến; giữ backend hoạt động suốt thời gian review.

### C2. Không có privacy policy, điều khoản hay đồng ý

> **Trạng thái 2026-12-24: đã code trên local, finding VẪN MỞ.** Trang `/privacy` (bản dự thảo) và link ở đăng nhập web/mobile, menu tài khoản đã có; chưa commit, chưa deploy. Production cố ý không hiển thị cho đến khi xong checklist B1–B10 trong [C2_PRIVACY_POLICY_PLAN.md](privacy/C2_PRIVACY_POLICY_PLAN.md). Bằng chứng dưới đây là hiện trạng lúc audit. Phần đồng ý thuộc C4 và H2.

- **Bằng chứng:** tìm `privacy|quyền riêng tư|chính sách|điều khoản|terms|consent|đồng ý` trong `src` chỉ ra các màn hình chính sách nghiệp vụ (học phí, khuyến mãi). Màn đăng nhập, quên mật khẩu, [AccountScreen.tsx](../src/features/user-profile/screens/AccountScreen.tsx) không có link nào.
- **Tác động:** 5.1.1(i) bắt buộc link trong App Store Connect **và** trong app. App xử lý dữ liệu trẻ em, khuôn mặt, chat, chứng từ chuyển khoản.
- **Khắc phục:** công bố privacy policy (dữ liệu thu thập, cách thu, mục đích, bên nhận gồm Firebase, nơi lưu ảnh, nhà cung cấp AI, thời hạn lưu, cách xoá, rút lại đồng ý, trẻ em); gắn link ở màn đăng nhập và trong menu tài khoản.

### C3. Không có xoá tài khoản trong app

- **Bằng chứng:** tài khoản được tạo ngay trong app ([UserCreateScreen.tsx:71,116](../src/features/user/screens/UserCreateScreen.tsx)). Chỉ admin xoá được ([UserDetailScreen.tsx:45](../src/features/user/screens/UserDetailScreen.tsx), quyền `USER_DELETE`). Menu tài khoản chỉ có đổi mật khẩu, email khôi phục, liên hệ, thông báo, đăng xuất.
- **Đã loại trừ:** tìm `deleteAccount`, `xóa/xoá tài khoản`, `vô hiệu`, mọi lệnh `javaApi.delete` cho user/auth; không có luồng tự xoá.
- **Lưu ý:** app không có đăng ký công khai, tài khoản do tổ chức cấp. Guideline nói về app "hỗ trợ tạo tài khoản", và binary này có tạo tài khoản, nên không nên trông chờ được miễn.
- **Khắc phục:** thêm "Xóa tài khoản" trong menu tài khoản, có xác nhận; backend xoá hoặc ẩn danh dữ liệu cá nhân, gồm cả ảnh và face embedding; nêu rõ dữ liệu buộc phải giữ theo luật và thời gian xử lý. Chỉ vô hiệu hoá là không đủ.

### C4. Khuôn mặt được thu thập mà không công bố và không xin đồng ý

- **Đăng ký khuôn mặt dưới tên "Ảnh đại diện":** [GeneralInfoScreen.tsx:135-136](../src/features/user-profile/screens/GeneralInfoScreen.tsx) gọi `updateFaceEmbedding` → `PATCH /persons/{id}/face-embedding` ([personApi.ts:68](../src/features/person/api/personApi.ts)); sheet tiêu đề "Ảnh đại diện" (dòng 274). Gợi ý duy nhất là chữ "Đang xác thực khuôn mặt" khi đang xử lý. Nhân viên làm được điều tương tự cho học viên, kể cả trẻ em ([PersonDetailScreen.tsx:168](../src/features/person/screens/PersonDetailScreen.tsx)).
- **Điểm danh:** camera tự chụp khi khuôn mặt đạt chất lượng và gửi `POST /face-check-in` để nhận diện ([faceCheckInApi.ts:302-306](../src/features/check-in/services/faceCheckInApi.ts)). Chế độ kiosk có thể được lệnh MQTT mở màn điểm danh ([useKioskCheckInCommand.ts:38-50](../src/features/sensor/hooks/useKioskCheckInCommand.ts)).
- **Đã có:** xem trước camera trực tiếp; hộp thoại quyền có câu "Camera được dùng để nhận diện khuôn mặt". Chưa nói gì về tải lên, lưu trữ, thời hạn, xoá. Có thể xoá dữ liệu qua "Xóa ảnh đại diện" (`DELETE /persons/{id}/face-embedding`, [personApi.ts:78](../src/features/person/api/personApi.ts)), nhưng nhãn không cho biết là xoá dữ liệu khuôn mặt.
- **Nhãn gây hiểu nhầm:** tab điểm danh khuôn mặt ghi "Quét mã" kèm icon QR ([appTabs.config.tsx:65](../src/routes/navigation/appTabs.config.tsx)), trong khi app không quét QR (2.3.1).
- **Khắc phục:** tách đăng ký khuôn mặt khỏi ảnh đại diện; màn đồng ý rõ ràng (thu gì, để làm gì, lưu ở đâu, bao lâu, ai xem, cách xoá), đồng ý của phụ huynh với trẻ vị thành niên; có cách điểm danh không dùng khuôn mặt; đặt thông báo tại kiosk; đổi nhãn tab "Quét mã" và ghi rõ nút xoá dữ liệu khuôn mặt; xoá file tạm sau khi gửi; không dùng dữ liệu khuôn mặt cho marketing (5.1.2(vi)).

### C5. Chi tiết khóa học hiển thị dữ liệu giả

- **Bằng chứng ban đầu:** [CourseDetailScreen.tsx](../src/features/course/screens/CourseDetailScreen.tsx) gọi `getEnrollment()`; `studentCommerceUtils.ts` tra trong `studentCommerceMock` và trả `enrollments[0]` khi không thấy. Route cũng fallback `enrollmentId ?? 'basic-current'`.
- **Đã xử lý (2026-12-24):**
  - Thêm hook `useStudentEnrollmentDetail(enrollmentId)` dùng `useCachedQuery` + `useQueryPersistence('STANDARD', 'person')` và phân tách `queryKey` theo `scopeKey` (User/Person/tenant), gọi trực tiếp `GET /student-enrollments/{id}`.
  - Loại bỏ `getEnrollment` khỏi `studentCommerceUtils.ts` và fallback `'basic-current'` khỏi cả hai route chi tiết ghi danh.
  - Cập nhật `CourseDetailScreen.tsx` hiển thị dữ liệu thật từ API (`courseSchedules`, `branch`, `status`, `startDate`–`endDate`, `studentPerson`), bổ sung metadata thật từ cache `course-purchases`/`student-enrollments` (khớp đúng `studentEnrollmentId`) và `courseApi.get(courseId)` khi thiếu tên khóa học. Không tự bịa số buổi/học phí/HLV khi backend không trả về.
  - Xử lý đầy đủ trạng thái: thiếu `enrollmentId`, không có quyền, loading skeleton, offline không cache, offline có cache (banner), lỗi 404, lỗi mạng + thử lại, và thu hồi ghi danh (admin).
- **Trạng thái:** Đã sửa code; cần kiểm chứng lại trên app thật với tài khoản/dữ liệu backend thực tế.

### C6. Lịch sử điểm danh và điểm rèn luyện là dữ liệu giả

- **Bằng chứng ban đầu:** `useAttendanceHistoryQuery.ts` trả `baseMockRecords` khi API trả rỗng, không chặn `__DEV__`; gán cứng `"Cơ sở 2"`, `"Ca 1"`. Bộ lọc trong `AttendanceHistoryScreen.tsx` luôn lấy từ mock. `TrainingScoreSheet.tsx` hiển thị `trainingScoreMock`.
- **Đã xử lý (2026-12-24):**
  - Loại bỏ `getMockHistoryRecords` và `baseMockRecords` khỏi `useAttendanceHistoryQuery.ts`; mọi nhánh trả `[]` khi API rỗng và không fallback mock khi API lỗi.
  - Chuyển `useAttendanceHistoryQuery` sang `useCachedQuery` + `useQueryPersistence('STANDARD', 'person')`, bổ sung `scopeKey` vào `queryKey` để cô lập cache theo User/Person/tenant, và trả `rawRecords` + `isOfflineWithoutData`.
  - Cập nhật `historyMappers.ts` ưu tiên `branch.name` và khung giờ `startTime–endTime` thật từ `classSession`/`courseSchedule`, bỏ hoàn toàn fallback cứng `"Cơ sở 2"`/`"Ca 1"`.
  - Cập nhật `AttendanceHistoryScreen.tsx` dựng bộ lọc từ `rawRecords` thật (ẩn nhóm bộ lọc rỗng trong `HistoryFilterContent.tsx`), tách rõ offline không cache / offline có cache / lỗi API / danh sách rỗng, và ẩn hoàn toàn `TrainingScoreFloatingButton` + `TrainingScoreSheet` khỏi luồng production (chưa có API điểm rèn luyện chuyên biệt tích hợp).
- **Trạng thái:** Đã sửa code & unit test (13/13 pass); cần kiểm chứng lại trên app thật với tài khoản/dữ liệu backend thực tế.

### C7. Firebase không được khởi tạo trên iOS

- **Bằng chứng:** AppDelegate của template Expo SDK 58 (`node_modules/expo/template.tgz`) không còn gọi `factory.startReactNative(`, vì React Native nay được khởi chạy trong `SceneDelegate`. Plugin `@react-native-firebase/app` 26.4.1 (`plugin/build/ios/appDelegate.js`, `modifySwiftAppDelegate`) cần dòng đó hoặc `self.moduleName` để chèn `FirebaseApp.configure()`. Không tìm thấy nên plugin chỉ cảnh báo và bỏ qua. Không có plugin nào trong `plugins/` bù lại.
- **Đã kiểm chứng:** đối chiếu regex của plugin với AppDelegate template; reviewer độc lập chạy thử hàm trong bộ nhớ và nhận đúng cảnh báo "Skipping Firebase addition".
- **Tác động:** Crashlytics và Firebase Messaging trên iOS không hoạt động. App có crash lúc khởi động hay không thì **chưa kiểm chứng**, cần build.
- **Khắc phục:** nâng React Native Firebase lên bản hỗ trợ scene lifecycle hoặc viết config plugin chèn `FirebaseApp.configure()`; kiểm tra AppDelegate sinh ra. Làm trước H7. Kiểm tra thêm việc upload dSYM cho Crashlytics iOS (chưa kiểm chứng).

## 3. High

### H1. Hardcode mã học viên `VQ_00123`

[account/courses/index.tsx](<../src/app/(app)/account/courses/index.tsx>) và `[enrollmentId]/index.tsx` truyền `studentCode="VQ_00123"`; [CourseDetailScreen.tsx:67](../src/features/course/screens/CourseDetailScreen.tsx) cũng link tới ví của mã này. Đường tới: Tài khoản → Ví điện tử → Khóa học tham gia. Kết quả là lỗi, rỗng hoặc dữ liệu người khác (cần kiểm chứng phân quyền backend). **Sửa:** dùng `personId` của ngữ cảnh đang đăng nhập.

> **Trạng thái 2026-12-24: đã sửa code/test.** Route tài khoản dùng `personId` của ngữ cảnh đang đăng nhập, không còn mã dự phòng ở cả hai route danh sách; chi tiết và đăng ký mở trong `/account/...`. Màn hướng dẫn nạp tiền cũng bỏ mã mẫu. Cần thử trên thiết bị với tài khoản thật.

### H2. Gửi dữ liệu cho chatbot AI mà không xin phép

> **Trạng thái 2026-12-24: DEFERRED – FEATURE DISABLED.** Trợ lý AI bị tắt trên mobile bằng cờ build `EXPO_PUBLIC_AI_ASSISTANT_ENABLED` (mặc định tắt, [env.ts](../src/config/env.ts)). Nút nổi và nút "Chat Trợ lý" bị ẩn; route `/chat/*` chuyển về trang chính, kể cả qua deep link; transport từ chối mọi request. Finding **chưa được khắc phục**, chỉ không còn tới được trong bản phát hành.
>
> **Bắt buộc xử lý trước khi bật lại (H2 và H3):**
>
> 1. Xin đồng ý trước tin nhắn đầu tiên, nêu tên Google (Gemini API), Cloudflare (Workers AI), Langfuse và loại dữ liệu gửi đi; cho từ chối và thu hồi; server cũng phải kiểm tra.
> 2. Mobile gửi `X-Chat-User-Token`. Hiện backend Python tin `X-User-Id` chưa xác thực và không lưu tin nhắn từ mobile, nên chưa thể kiểm tra đồng ý hay đối chiếu báo cáo.
> 3. "Báo cáo" lưu vào hàng đợi kiểm duyệt thật trong DB và có người xử lý; bỏ các hành động giả.
> 4. Server lọc đầu vào, đầu ra và ảnh. Chưa thấy cấu hình lọc riêng trong backend Python.
> 5. Hiện ghi chú "AI có thể trả lời sai".
> 6. Cập nhật Privacy Policy, App Privacy, bảng phân loại tuổi và Review Notes, rồi gửi bản mới để Apple duyệt.

- **Bằng chứng:** [adkAgentTransport.ts:230-301](../src/features/chat/domain/adkAgentTransport.ts) gửi tin nhắn, ảnh đính kèm, `user_id`; [useChatSession.ts:154-163](../src/features/chat/hooks/useChatSession.ts) thêm JWT, `X-Tenant-Id`, `X-User-Id`. Không có màn đồng ý hay thông báo chia sẻ dữ liệu.
- **Đã có:** công bố là "Trợ lý AI của TaekLink".
- **Đã kiểm chứng (đọc source backend Python, 2026-12-24):** nội dung chat đi tới Google Gemini API, Cloudflare Workers AI (định tuyến) và Langfuse (giám sát, khi được cấu hình).
- **Sửa:** nếu dùng LLM bên thứ ba, xin đồng ý trước tin nhắn đầu tiên, nêu tên nhà cung cấp và loại dữ liệu, cho từ chối và thu hồi; cập nhật privacy policy; không gửi định danh mô hình không cần.

### H3. Báo cáo tin nhắn AI là giả, không thấy lọc nội dung

> **Trạng thái 2026-12-24: DEFERRED – FEATURE DISABLED.** Không còn tới được khi trợ lý AI tắt. Điều kiện bật lại: xem H2.

[useChatSession.ts:514-522](../src/features/chat/hooks/useChatSession.ts) chỉ hiện toast "Đã gửi báo cáo tin nhắn tới quản trị viên CLB.", không gọi API. "Thu hồi", "Chuyển tiếp" cũng chỉ đổi trạng thái cục bộ hoặc hiện toast. Phía client không có lọc; phía server cần kiểm chứng. **Sửa:** gửi báo cáo tới hàng đợi kiểm duyệt thật, xác nhận server lọc đầu vào, đầu ra và ảnh; bỏ hành động giả; thêm ghi chú "AI có thể trả lời sai".

### H4. Không có kênh liên hệ hoạt động

"Liên hệ" trong tài khoản hiện "coming soon" ([AccountScreen.tsx:128-130](../src/features/user-profile/screens/AccountScreen.tsx)); hotline và các thẻ hỗ trợ chỉ hiện "đang được phát triển" ([CustomerSupportScreen.tsx:24-45](../src/features/support/screens/CustomerSupportScreen.tsx)); `SupportModal` không được dùng ở đâu. Liên hệ duy nhất là số Zalo để sao chép, chỉ hiện khi quên mật khẩu mà không có kênh khôi phục. Trên màn "Thông tin chung", hai nút nổi tai nghe và Zalo chỉ là hình, không bấm được ([GeneralInfoScreen.tsx:415-433](../src/features/user-profile/screens/GeneralInfoScreen.tsx)). Nút chatbot nổi (mọi tab trừ điểm danh) mở màn hỗ trợ này; "Hỏi TBot" mở chat AI mà không cần quyền hay cờ tính năng. **Sửa:** điện thoại/email bấm được ở màn đăng nhập và menu tài khoản; chuẩn bị Support URL.

> **Trạng thái 2026-12-24: đã sửa trong app.** Gọi điện, email và Zalo bấm được ở màn đăng nhập, Tài khoản → Liên hệ và "Thông tin chung". Màn hỗ trợ bỏ các thẻ chưa làm và khu yêu cầu rỗng. Cần thử trên thiết bị thật.
>
> **Còn mở: Support URL.** Trang `/support` trên web hiện là bộ công cụ nội bộ, không dùng để nộp được. Cần một trang công khai có thông tin liên hệ.

### H5. Nút chết và tính năng chưa làm

| Vị trí                                                                                                                         | Vấn đề                            |
| ------------------------------------------------------------------------------------------------------------------------------ | --------------------------------- |
| [activities.constants.tsx:41](../src/features/activities/components/activities.constants.tsx) "Bảng xếp hạng" (`defaultQuick`) | Bấm không có gì xảy ra            |
| [ChatComposerBar.tsx:207](../src/features/chat/components/ChatComposerBar.tsx) tìm kiếm, nhập giọng nói, hội thoại giọng nói   | DEFERRED (AI đang tắt)            |
| [AccountScreen.tsx:107](../src/features/user-profile/screens/AccountScreen.tsx) "Thành tích"                                   | Coming soon                       |
| [BranchDetailScreen.tsx:330](../src/features/branch/screens/BranchDetailScreen.tsx) "Thiết bị"                                 | Coming soon                       |
| Màn hỗ trợ, tab "Đang xử lý"/"Hoàn thành"                                                                                      | Đã bỏ khỏi màn hình               |

**Sửa:** ẩn các mục này cho tới khi làm xong.

### H6. Tắt toàn bộ ATS

[app.config.ts:29-32](../app.config.ts) đặt `NSAllowsArbitraryLoads: true` (template Expo mặc định là `false`). Apple yêu cầu giải trình; mật khẩu, token, ảnh khuôn mặt có thể đi qua kênh không mã hoá. **Sửa:** chỉ dùng HTTPS, bỏ cờ này, giữ `NSAllowsLocalNetworking` cho thiết bị LAN.

### H7. Push không chạy trên iOS

`getToken`, refresh và cleanup thoát sớm nếu không phải Android ([notificationService.native.ts:105,116,199](../src/infrastructure/notifications/notificationService.native.ts)); [authSessionService.ts:136](../src/features/authentication/services/authSessionService.ts) cũng vậy. Quên mật khẩu có lựa chọn "Gửi qua ứng dụng đang đăng nhập" ([ForgotPasswordScreen.tsx:77](../src/features/authentication/screens/ForgotPasswordScreen.tsx)), mã này không tới được người chỉ dùng iOS. iOS không bao giờ xin quyền hay đăng ký token. Trong khi đó app khai `UIBackgroundModes: remote-notification`, có công tắc "Nhận thông báo đẩy" ([NotificationPreferencesScreen.tsx:92](../src/features/notification/screens/NotificationPreferencesScreen.tsx)); background handler đã bị comment. **Sửa:** hoặc làm đầy đủ push iOS (xin quyền đúng ngữ cảnh, APNs key trên Firebase), hoặc bỏ background mode và ẩn công tắc. Nếu làm, không đưa dữ liệu nhạy cảm vào push (4.5.4); hiện mã OTP đặt lại mật khẩu được gửi qua push.

### H8. Purpose string sai hoặc thừa

Giá trị dự kiến trong Info.plist (từ introspect):

| Key                              | Vấn đề                                                                               |
| -------------------------------- | ------------------------------------------------------------------------------------ |
| `NSCameraUsageDescription`       | Nói quét QR nhưng `src` không có chỗ quét; không nói nhận diện khuôn mặt             |
| `NSPhotoLibraryUsageDescription` | Chỉ nói ảnh đại diện; thực tế còn chứng từ chuyển khoản, ảnh chat, đăng ký khuôn mặt |
| `NSMicrophoneUsageDescription`   | "khi quay video" nhưng app không quay/ghi âm                                         |
| `NSFaceIDUsageDescription`       | Chuỗi tiếng Anh mặc định của `expo-secure-store`; app không dùng Face ID             |
| Các chuỗi tiếng Việt             | Ghi "TaekLink" trong khi app tên "TaekLink"                                          |

**Sửa:** viết đúng mục đích thật; đặt `faceIDPermission: false`; tắt barcode scanner. Với microphone, thử đặt `microphonePermission: false` ở `expo-camera` rồi kiểm tra bản upload: thư viện camera vẫn tham chiếu API âm thanh nên App Store Connect có thể đòi lại chuỗi này (khi đó giữ chuỗi trung thực).

> **Trạng thái 2026-12-24: đã sửa cấu hình, cần kiểm tra archive.** Chuỗi camera nêu nhận diện khuôn mặt, chuỗi ảnh nêu chứng từ chuyển khoản, bỏ Face ID, tắt barcode scanner. Giữ chuỗi microphone (ghi rõ app không ghi âm) vì thư viện camera tham chiếu API âm thanh.

### H9. Quyền truy cập cho App Review

App chỉ đăng nhập bằng tài khoản được cấp. Repo không có tài liệu tài khoản demo hay Review Notes. **Cần:** tài khoản cho từng vai trò (phụ huynh/học viên, HLV, admin) có sẵn dữ liệu, không vướng OTP; video và hướng dẫn cho điểm danh khuôn mặt, kiosk/MQTT, phòng đấu cần mã phòng.

### H10. Access token mạng xã hội được lưu ngoài thiết bị

- **Bằng chứng:** [ConnectSocialAccountTokenScreen.tsx:85-123](../src/features/marketing/screens/ConnectSocialAccountTokenScreen.tsx) gửi token người dùng dán vào lên backend để xác thực và lưu; `socialAccounts.api.ts` cập nhật/xoá trên server. Màn này cần quyền `MARKETING_SOCIAL_ACCOUNT_CREATE`.
- **Guideline:** 5.1.1(v) quy định app không được lưu thông tin đăng nhập hay token mạng xã hội ngoài thiết bị, và phải cho thu hồi quyền trong app. Đây là token trang của tổ chức do nhân viên quản lý, nên Apple có áp dụng chặt hay không là điều cần cân nhắc.
- **Khắc phục:** chuyển việc kết nối sang web quản trị (bỏ khỏi bản iOS), hoặc giải trình trong Review Notes và chấp nhận rủi ro. Dù chọn cách nào, mã hoá token phía server và có nút ngắt kết nối (API xoá đã có; chưa kiểm tra UI).

> **Trạng thái 2026-12-24: đã giảm rủi ro trên iOS, chưa đóng hẳn.** Bản iOS không còn nhập token: ẩn "Thêm kênh", "Kết nối lại", "Cập nhật token"; hai route `create`/`connect` chuyển về danh sách kênh ([socialTokenEntry.ts](../src/features/marketing/constants/socialTokenEntry.ts)). Android giữ nguyên. Token đã lưu vẫn nằm trên server (mã hoá AES-GCM) cho tới khi quản trị viên bấm "Ngắt kết nối" ở Chi tiết kênh → Cấu hình (gọi API xoá token sẵn có).

## 4. Medium

> **Cập nhật 2026-12-24:** đã gỡ toàn bộ MQTT, kiosk và quản lý thiết bị. App không còn kết nối thiết bị trong LAN nên đã bỏ `NSLocalNetworkUsageDescription` ; M2 không còn áp dụng. Các nhắc đến MQTT/kiosk trong phần phát hiện là hiện trạng trước khi gỡ.
>
> **Trạng thái 2026-12-24:** M2, M3, M4 đã sửa code. M6 mở lại: thẻ đánh giá đã được khôi phục theo yêu cầu, các ngôi sao vẫn chưa bấm được. M2 cần kiểm tra Info.plist của archive; M4 cần khai báo file `GOOGLE_SERVICE_INFO_PLIST` trên EAS. M5: phần khuôn mặt đã yêu cầu người giám hộ đồng ý (xem C4). M7: chưa có bằng chứng lỗi, chờ chạy thử trên iPad. M1 chưa làm.

| ID  | Finding                                                                                                                                 | Guideline                                                                                                           | Bằng chứng                                                                             | Khắc phục                                                                                                        |
| --- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| M1  | Tab đầu sau đăng nhập chỉ có logo, tên, số điện thoại và "Phiên đăng nhập"                                                              | 4.2, 4.0 (đánh giá chủ quan)                                                                                        | [HomeScreen.tsx:99](../src/features/home/screens/HomeScreen.tsx)                       | Làm dashboard thật hoặc đổi tab mặc định                                                                         |
| M2  | Bản release không có `NSLocalNetworkUsageDescription`: chuỗi của dev launcher bị build phase xoá, trong khi app gọi thiết bị qua IP LAN | 5.1.1(ii), [TN3179](https://developer.apple.com/documentation/technotes/tn3179-understanding-local-network-privacy) | [deviceApi.ts:28](../src/features/device-management/api/deviceApi.ts)                  | Thêm chuỗi riêng trong `infoPlist`; kiểm tra Info.plist của archive                                              |
| M3  | Hộp thoại xin quyền camera tự chế dùng "Cho phép" / "Để sau" trước hộp thoại hệ thống                                                   | 5.1.1(iv), HIG (cần kiểm chứng)                                                                                     | [CheckInScreen.tsx:589-598](../src/features/check-in/screens/CheckInScreen.tsx)        | Dùng "Tiếp tục" rồi gọi ngay hộp thoại hệ thống                                                                  |
| M4  | Đường dẫn mặc định tới `GoogleService-Info.plist` không tồn tại; file thật ở `ios/`, thư mục mà `prebuild --clean` sẽ xoá               | 2.1 (rủi ro build/khởi chạy)                                                                                        | [app.config.ts:23-25](../app.config.ts)                                                | Chuyển file ra ngoài `ios/`; dùng EAS file secret `GOOGLE_SERVICE_INFO_PLIST`                                    |
| M5  | Có trẻ em dùng app nhưng không thấy ghi nhận đồng ý của phụ huynh                                                                       | 5.1.4, 2.3.6                                                                                                        | Vai trò student/guardian trong `auth.types.ts`                                         | Không chọn Kids Category; trả lời đúng bảng phân loại tuổi (AI, chat, nội dung người dùng); thu đồng ý phụ huynh |
| M6  | Thẻ đánh giá 5 sao không bấm được                                                                                                       | 2.1(a), 5.6.1                                                                                                       | [AccountRatingCard.tsx](../src/features/user-profile/components/AccountRatingCard.tsx) | Xoá, hoặc dùng `SKStoreReviewController`                                                                         |
| M7  | App chỉ cho iPhone nhưng reviewer có thể chạy trên iPad; chưa kiểm tra bố cục và khoá xoay                                              | 2.4.1, 4.0 (cần thử)                                                                                                | `ios.supportsTablet` chưa đặt; `orientation: "default"`                                | Chạy thử camera, bottom sheet, phòng đấu trên iPad                                                               |

## 5. Low

> **Trạng thái 2026-12-24:** L2, L3, L4, L6, L9 đã sửa. L1 đã sửa (cập nhật 2026-12-24): bỏ lời xin quyền thư viện ảnh ở nạp ví, thông tin chung, chi tiết nhân sự và chat; mở thẳng trình chọn của hệ thống. L4 chỉ gỡ route `/mqtt-sensor` và `top-up-guide`, giữ file màn hình. L5 đã đổi tên thành "Quản lý tính năng", còn phải mô tả trong Review Notes. L3 cần xác nhận khi trả lời export compliance. L7 (cập nhật 2026-12-24): đã đổi nhãn trong app thành "Số dư học phí"; có nháp [Review Notes](app-review-notes-tuition-balance.md) và [chính sách không hoàn học phí](privacy/REFUND_POLICY_vi_DRAFT.md), chưa công bố. L8 chưa làm.

| ID  | Finding                                                                                                                                                                                                                                                    | Guideline         | Khắc phục                                                                             |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------- |
| L1  | Xin quyền toàn bộ thư viện ảnh dù picker hệ thống không cần ([TopUpScreen.tsx:104](../src/features/wallet/screens/TopUpScreen.tsx), GeneralInfo:179, PersonDetail:208)                                                                                     | 5.1.1(iii)        | Bỏ lời gọi xin quyền                                                                  |
| L2  | `console.log` góc mặt, đường dẫn ảnh, URL broker trong release (`useFaceScanner.ts`, `faceImageProcessor.ts`, `mqttClient.ts`)                                                                                                                             | 5.1.1             | Bọc `__DEV__`                                                                         |
| L3  | Chưa khai `ITSAppUsesNonExemptEncryption`                                                                                                                                                                                                                  | Export compliance | Đặt `ios.config.usesNonExemptEncryption` sau khi xác nhận chỉ dùng mã hoá miễn trừ    |
| L4  | Màn hình mồ côi: hướng dẫn nạp tiền (đã bỏ mã mẫu), chẩn đoán `/mqtt-sensor`, chat nhân viên giả lập (`/chat/[peerId]`, đã chặn khi AI tắt)                                                                                                                      | 2.1, 2.5.19       | Xoá                                                                                   |
| L5  | Tên "Tính năng phát triển" và cờ tính năng từ xa                                                                                                                                                                                                           | 2.3.1, 2.5.19     | Đổi tên, mô tả trong Review Notes, không bật tính năng chưa duyệt                     |
| L6  | Tên dự phòng "NGUYỄN HOÀNG MINH QUÂN" ([AccountScreen.tsx:77](../src/features/user-profile/screens/AccountScreen.tsx)); thương hiệu "totalTKD+" ở phòng đấu; giao diện (đăng nhập, khởi động, Home, điểm danh) ghi "TaekLink" trong khi app tên "TaekLink" | 2.1, 5.2.1        | Dùng chuỗi trung tính; xác nhận quyền dùng tên                                        |
| L7  | "Ví điện tử" dễ bị hiểu là dịch vụ thanh toán có giấy phép                                                                                                                                                                                                 | 3.1, 5.1.1(ix)    | Cân nhắc "Số dư học phí"; giải thích trong Review Notes; công bố chính sách hoàn tiền |
| L8  | CRM lưu thông tin khách tiềm năng và trẻ em                                                                                                                                                                                                                | 5.1.1, 5.2.2      | Nêu trong privacy policy; xác nhận cơ sở thu thập và điều khoản API mạng xã hội       |
| L9  | Màn "Explore" của template Expo vẫn trong bundle, nhắc Android ([ExploreScreen.tsx:38,70](../src/features/explore/screens/ExploreScreen.tsx)); tab bị ẩn nên có lẽ không mở được (chưa thử chạy)                                                           | 2.3.10, 2.1       | Xoá route và feature                                                                  |

> **Cập nhật 2026-12-24 (L6):** đã gỡ toàn bộ tính năng đối kháng, trọng tài và phòng luyện tập (kèm thương hiệu "totalTKD+"); tên dự phòng và tiêu đề đăng nhập đã trung tính; các ví dụ gợi ý trong form không còn dùng "Văn Quán". Tên cơ sở lấy từ dữ liệu backend được giữ nguyên.

## 6. Đã kiểm tra, không phải lỗi

- **Thanh toán:** gói tập, buổi học thêm, dụng cụ đều là hàng hoá/dịch vụ dùng ngoài app, thuộc 3.1.3(e), **không được dùng IAP**. Không thấy nội dung số nào được mở khoá bằng số dư; không có StoreKit hay cổng thanh toán. Nếu sau này bán nội dung số từ số dư thì vi phạm 3.1.1.
- **Đăng nhập (4.8):** chỉ số điện thoại và mật khẩu, không bắt buộc Sign in with Apple.
- **Tracking:** không thấy SDK quảng cáo/analytics, không dùng IDFA, không cần ATT.
- **UIScene (iOS 27 SDK):** template Expo SDK 58 đã có `UIApplicationSceneManifest` và `SceneDelegate`. Xác nhận lại trên archive.
- **UI do server điều khiển (chat):** registry component cố định, không thấy `eval`/WebView; không coi là tải code (2.5.2).
- **Lưu token:** SecureStore `WHEN_UNLOCKED_THIS_DEVICE_ONLY`; đăng xuất xoá token và cache.
- **Icon:** 1024×1024, không alpha.
- **Mock khác:** `checkIn.mock.ts`, `marketing.mock.ts` không được code production import. Công cụ debug ở Home có chặn `__DEV__`.
- **Privacy manifest:** React Native và nhiều gói Expo kèm `PrivacyInfo.xcprivacy`; quét nhanh thư mục iOS của các gói không có manifest không thấy required-reason API. Vẫn phải xem Privacy Report của archive.

## 7. Dữ liệu cần khai trong App Privacy

Dự kiến tất cả đều **liên kết danh tính**, không dùng để tracking. Đối chiếu lại với backend.

| Nhóm Apple            | Dữ liệu                                                                                   |
| --------------------- | ----------------------------------------------------------------------------------------- |
| Contact Info          | Họ tên, điện thoại, email khôi phục                                                       |
| Sensitive Info        | Ảnh khuôn mặt, face embedding (gồm trẻ em)                                                |
| Photos or Videos      | Ảnh đại diện, chứng từ chuyển khoản, ảnh chat (chỉ khi bật AI)                            |
| User Content          | Chat với AI (chỉ khi bật AI), tài liệu tải lên, lý do xin nghỉ (có thể chứa thông tin sức khoẻ), thông báo |
| Identifiers           | User/person ID, installation ID, FCM/Firebase installation ID                             |
| Purchases / Financial | Số dư, giao dịch, yêu cầu nạp, ghi danh                                                   |
| Diagnostics           | Crash data (Crashlytics)                                                                  |
| Other Data            | Ngày sinh, giới tính, mã cá nhân, đai, điểm danh, dữ liệu CRM                             |

## 8. Checklist trước khi submit

**Sửa trong app**

- [ ] C1: URL HTTPS production; build fail nếu thiếu
- [ ] C2: link privacy policy trong app
- [ ] C3: xoá tài khoản trong app, backend xoá cả dữ liệu khuôn mặt
- [ ] C4: đồng ý khuôn mặt, đồng ý phụ huynh, tách khỏi ảnh đại diện
- [ ] C7: `FirebaseApp.configure()` có trong AppDelegate sinh ra
- [ ] H10: token mạng xã hội (đã ẩn nhập token trên iOS; đã có nút ngắt kết nối; còn token cũ trên server)
- [ ] C5, C6, H1: không còn mock hay ID cứng trên đường production (đã sửa code, chờ kiểm thiết bị)
- [ ] H2, H3: **DEFERRED – FEATURE DISABLED**. Xác nhận bản build không đặt `EXPO_PUBLIC_AI_ASSISTANT_ENABLED=true`; làm đủ điều kiện ở H2 trước khi bật lại
- [ ] H4, H5: liên hệ thật (đã có trong app, còn Support URL), ẩn tính năng chưa làm
- [ ] H6: bỏ `NSAllowsArbitraryLoads`
- [ ] H7: push iOS chạy được hoặc gỡ bỏ
- [ ] H8: purpose string đúng (đã sửa cấu hình, chờ kiểm tra archive)
- [ ] M1, M5, M6, M7 (M2, M3, M4 đã sửa code)

**Kiểm tra trên bản build**

- [ ] Build bằng Xcode 26 trở lên (bắt buộc từ 28/04/2026)
- [ ] Info.plist của archive: ATS, purpose string, không còn khoá local network, scene manifest
- [ ] Privacy Report của Xcode, không có cảnh báo ITMS sau khi upload
- [ ] Test thiết bị thật (iPhone và iPad), mạng IPv6-only (2.5.5), từ chối từng quyền
- [ ] TestFlight với đúng tài khoản sẽ giao cho reviewer
- [ ] Crashlytics nhận được báo cáo từ bản release

**App Store Connect**

- [ ] Privacy Policy URL, Support URL
- [ ] App Privacy theo mục 7
- [ ] Bảng câu hỏi phân loại độ tuổi; không chọn Kids Category
- [ ] Tên, mô tả, screenshot khớp app thật, không nhắc nền tảng khác, không quảng cáo trợ lý AI khi tính năng đang tắt
- [ ] Trả lời export compliance
- [ ] Trạng thái DSA trader nếu phát hành ở EU
- [ ] Nên dùng tài khoản developer của pháp nhân (5.1.1(ix), dữ liệu nhạy cảm)
- [ ] Review Notes: tài khoản demo, mô hình thanh toán ngoài app (3.1.3(e)), dữ liệu khuôn mặt (thu gì, lưu bao lâu, chia sẻ với ai), chức năng theo vai trò

## 9. Giới hạn của audit

- Đã qua một lượt review độc lập: không finding nào bị bác bỏ; bổ sung C7, nâng phần token mạng xã hội thành H10, hạ màn Explore xuống Low, chỉnh điều kiện tái hiện của C6.

- Không build, không chạy trên thiết bị hay simulator, không gọi backend.
- Hai skill `app-store-audit` / `app-store-compliance` tham chiếu script guard, `rejection-patterns.json` và tài liệu playbook **không có trong repo**, nên **không chạy bộ quét tự động**. Audit làm thủ công theo quy trình của skill và guideline gốc.
- Chưa thấy metadata, screenshot, age rating, privacy label trên App Store Connect.
- Chưa kiểm tra được phía server: lưu trữ khuôn mặt, nhà cung cấp AI, kiểm duyệt, xoá dữ liệu, phân quyền theo mã học viên.
- Ngoài phạm vi Apple: dữ liệu khuôn mặt và trẻ em còn chịu pháp luật bảo vệ dữ liệu cá nhân của Việt Nam; nên có người phụ trách pháp lý xem riêng.
