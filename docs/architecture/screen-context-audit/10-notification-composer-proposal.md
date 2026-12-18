# 10 — Shared Notification Composer (PROPOSAL — không code)

> Mọi nội dung dưới đây là **PROPOSED**. Context contract KHÔNG phải API hiện có. Backend thật (notification-mobile-guide.md §4): `GET /capabilities`, `GET /targets`, `POST /preview`, `POST /send`, lịch sử, `retry`.

## 1. Hiện trạng cần biết trước (AS-IS)

1. FE đã có `ManualAnnouncementScreen` (route /admin/announcements) — form tiêu đề/nội dung/khẩn + ô **vai trò nhập tay (CSV)**, nút Xem trước/Gửi ngay. Gọi `notificationPolicyApi.previewAnnouncement/sendAnnouncement` (notificationPolicyApi.ts:65-81) với body `roleCodes` (BE ghi deprecated) và `clientRequestId = "ann-<time>-<rand>"` (ManualAnnouncementScreen.tsx:27-29) — BE yêu cầu UUID. Menu vào màn chỉ hiện với role SYSTEM_ADMIN (AccountScreen.tsx:127-131).
2. `SessionDetailSheet` đã có nút Bullhorn "Gửi thông báo" (SessionDetailSheet.tsx:122-137) nhưng **handler rỗng** (SessionScheduleScreen.tsx:285-287) và **hiện cho mọi vai trò**.
3. FE không có client cho capabilities/targets/lịch sử/retry và permission ANNOUNCEMENT_* chưa có trong permissions.ts.
4. Người nhận chạm vào ANNOUNCEMENT không có deep link (notificationNavigationRegistry.ts:518-520).

⇒ Composer nên **thay thế/nâng cấp** ManualAnnouncementScreen thay vì tạo song song.

## 2. Context contract đề xuất (PROPOSED)

| Field | Kiểu | Ý nghĩa | Ghi chú bảo mật |
|---|---|---|---|
| sourceScreenId | string | Screen ID nguồn (vd S-SESSION-DETAIL) | Chỉ để telemetry/UX; BE không tin |
| sourceRoute | string | route + params | Dùng quay lại |
| targetType | AnnouncementTargetType | CLASS_SESSION, COURSE, … | Phải ∈ capabilities.allowedTargetTypes |
| targetId | string | classSessionId/courseId/branchId(số)/roleCode | BE kiểm tra tồn tại + quyền + tenant |
| targetIds | string[] | nhiều target (≤ limits.maxTargets=50) | Khử trùng ở BE |
| targetDisplayName | string | tên hiển thị tạm | **Không gửi lên BE** (BE lấy tên từ DB) |
| relatedEntityType/Id | string | đối tượng liên quan để làm deep link (vd Course của buổi) | PROPOSED |
| recipientPreview | object | KẾT QUẢ của POST /preview | KHÔNG phải input; FE không tự tính |
| allowedTargetScopes | string[] | loại target được phép đổi trong Composer | Giao với capabilities |
| deepLinkContext | object | referenceType + id để người nhận mở màn liên quan | Cần BE hỗ trợ trong payload |

## 3. Khóa phạm vi vs cho đổi

| Điểm vào | Chế độ | Lý do |
|---|---|---|
| Chi tiết buổi tập / Sheet lịch | **Khóa** CLASS_SESSION (chỉ cho thu hẹp audience) | Ngữ cảnh buổi rõ ràng; tránh gửi nhầm buổi khác |
| Chi tiết khóa | Khóa COURSE, **cho thu hẹp** xuống COURSE_SCHEDULE | Course ≠ CourseSchedule |
| Chi tiết cơ sở | Khóa BRANCH | Báo tạm đóng |
| Danh sách học viên (chọn nhiều) | **Cho chọn/bỏ** PERSON (≤50) | Nhóm tùy ý |
| Tab Thông báo / Tính năng | **Mở** — Target Picker qua /targets | Thông báo toàn trung tâm |

## 4. Luồng

1. Màn nguồn dựng context → mở Composer (Bottom Sheet cho gửi nhanh; Stack khi chọn nhiều người).
2. Composer gọi `GET /capabilities` (cache theo phiên). Nếu `canSend=false` hoặc targetType ∉ allowedTargetTypes → **không hiện entry** (và nếu mở bằng link thì hiện trạng thái không có quyền).
3. Nhập tiêu đề (≤150, khẩn trừ độ dài tiền tố "Khẩn: "), nội dung (≤1000), audience (STUDENT/GUARDIAN/STAFF theo capabilities.allowedAudienceTypes), khẩn (cần ANNOUNCEMENT_SEND_URGENT).
4. `POST /preview` → hiển thị studentCount, uniqueAccountCount, pushEligible, noDevice, missingAccountStudentCount, `warnings[]`. **Không tin số do FE tính.**
5. Xác nhận (tóm tắt target + số người) → `POST /send` với `clientRequestId` UUID sinh **một lần** cho mỗi lần mở Composer (idempotency; 409 nếu nội dung đổi).
6. Kết quả: toast + điều hướng tới Lịch sử/Chi tiết announcement (TO-BE) hoặc quay lại màn nguồn.

## 5. Các vấn đề phải xử lý

| Chủ đề | Đề xuất |
|---|---|
| Chọn nhiều người nhận | Multi-select ở danh sách, tối đa 50 target; trên 50 → dùng target nhóm (COURSE/COURSE_SCHEDULE) |
| Gửi toàn trung tâm | Target TENANT; cần SEND_TENANT; xác nhận 2 bước nêu số tài khoản |
| Preview | Bắt buộc trước khi bật nút Gửi |
| Xác nhận trước gửi | Dialog tóm tắt (ConfirmationDialog hiện có) |
| Quyền tạo + quyền quản lý đối tượng nguồn | FE chỉ ẩn/hiện theo capabilities; **BE kiểm tra lại** (AnnouncementAccessPolicy: HLV chỉ target thuộc lịch ACTIVE được phân công) |
| Audience resolution | Hoàn toàn ở BE (AnnouncementTargetResolver.java:87-184); FE không có danh sách học viên của buổi/khóa |
| Khử trùng người nhận | BE gộp theo tài khoản (uniqueAccountCount; COALESCED) |
| Tenant isolation | BE (RLS theo AnnouncementAccessPolicy.java:21-22); FE không gửi tenantId |
| Deep link khi nhấn thông báo | Cần mở rộng registry cho ANNOUNCEMENT + payload (referenceType/Id liên quan); xử lý contextPersonId ≠ person active (hiện FE chưa xử lý) |
| Audit trail | BE lịch sử announcement (GET /, /{id}, /{id}/recipients); FE cần màn lịch sử (TO-BE) |
| Đối tượng nguồn bị xóa/ngừng | Khi mở: refetch nguồn; nếu 404/INACTIVE → vô hiệu hóa; BE báo lỗi target không tồn tại |
| Rate limit | 429 ANNOUNCEMENT_RATE_LIMIT_EXCEEDED → thông báo thân thiện |
| Lỗi idempotency | 409 ANNOUNCEMENT_IDEMPOTENCY_CONFLICT → tạo lại clientRequestId sau khi người dùng sửa nội dung |

## 6. Không tin FE

Target ID, số người nhận, quyền đều do FE truyền/hiển thị chỉ để UX. BE phải (và theo source đã) kiểm tra: quyền (AnnouncementAccessPolicy), target tồn tại, tenant, audience hợp lệ, giới hạn tốc độ. Mọi ô chưa kiểm chứng bằng chạy thật được đánh dấu BACKEND_VERIFICATION_REQUIRED trong 11-api-data-permission-gap-analysis.md.

## 7. Mockups

- [01-session-detail-entry.svg](mockups/01-session-detail-entry.svg)
- [02-composer-session-scope-locked.svg](mockups/02-composer-session-scope-locked.svg)
- [03-composer-confirm-preview.svg](mockups/03-composer-confirm-preview.svg)
- [04-course-detail-composer.svg](mockups/04-course-detail-composer.svg)
- [05-branch-detail-composer.svg](mockups/05-branch-detail-composer.svg)
- [06-timetable-sheet-entry.svg](mockups/06-timetable-sheet-entry.svg)
- [07-student-list-bulk-composer.svg](mockups/07-student-list-bulk-composer.svg)
- [08-notification-tab-global-composer.svg](mockups/08-notification-tab-global-composer.svg)
