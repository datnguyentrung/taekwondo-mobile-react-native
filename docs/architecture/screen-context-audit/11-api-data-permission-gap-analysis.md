# 11 — API / Data / Permission Gap Analysis

Phân loại: **FE** (thiếu ở mobile), **BE-OK** (BE đã có theo guide/source), **VERIFY** (cần xác minh BE), **DATA** (thiếu dữ liệu ở màn).

## A. API readiness

| # | Hạng mục | Trạng thái | Evidence |
|---|---|---|---|
| A1 | GET /notifications/announcements/capabilities | BE-OK; FE chưa có client | BE guide §3.3; notificationPolicyApi.ts (không có) |
| A2 | GET /announcements/targets (picker) | BE-OK; FE chưa có client | BE guide §4.1 |
| A3 | POST /preview, /send | BE-OK; FE có client nhưng body lệch contract (roleCodes deprecated, thiếu targets/audiences) | notificationPolicyApi.ts:19-26,65-81 |
| A4 | clientRequestId phải UUID | **FE lệch**: "ann-<time>-<rand>" | ManualAnnouncementScreen.tsx:27-29 |
| A5 | Lịch sử / chi tiết / recipients / retry | BE-OK; FE chưa có | BE guide §4.3 |
| A6 | PreviewResponse chi tiết (warnings, noDevice, missingAccountStudent) | BE-OK; FE chỉ đọc recipientCount (ManualAnnouncementScreen.tsx:47) | |
| A7 | Idempotent replay / 409 / 429 | BE-OK; FE chỉ có toast lỗi chung (dòng 63-65) | |
| A8 | Target ANNOUNCEMENT deep link | **FE thiếu**: registry trả null | notificationNavigationRegistry.ts:518-520 |

## B. Data gaps (FE)

| # | Màn | Thiếu | Hệ quả |
|---|---|---|---|
| B1 | S-SESSION-DETAIL / calendar | courseScheduleId; danh sách học viên; số người nhận | Chỉ dùng CLASS_SESSION; phạm vi lịch phải nhờ BE |
| B2 | S-COURSE-DETAIL | Học viên đang học; "kiểm tra cuối khóa" không có entity | Chỉ gửi COURSE/COURSE_SCHEDULE |
| B3 | S-BRANCH-DETAIL | Số học viên/lớp thuộc cơ sở | Không ước lượng được ở FE; dựa /preview |
| B4 | S-STUDENT-LIST / ROSTER | Multi-select chưa có; phân trang | Bulk cần thiết kế mới |
| B5 | S-PERSON-DETAIL | `studentCode` vs personId chưa rõ | Rủi ro gửi nhầm person |
| B6 | Route /account/courses | Gán cứng studentCode="VQ_00123" | ID không đáng tin để làm target |
| B7 | PERSON (phụ huynh) | FE không có model Guardian riêng trong màn đã phân tích | Audience GUARDIAN do BE resolve |

## C. Permission gaps

| # | Vấn đề | Evidence |
|---|---|---|
| C1 | permissions.ts thiếu 6 permission ANNOUNCEMENT_* (BE có) | permissions.ts:14-204 vs PermissionDefinition.java:78-83 |
| C2 | permissions.sync.test chỉ đối chiếu khi repo BE có sẵn tại đường dẫn cũ (D:\\TKD_Van_Quan\\…) | permissions.ts:3 |
| C3 | Entry gửi thông báo hiện gate theo chuỗi role 'SYSTEM_ADMIN' thay vì capabilities/permission | AccountScreen.tsx:127 |
| C4 | Nút Bullhorn ở SessionDetailSheet không gate | SessionDetailSheet.tsx:122-137 |
| C5 | /courses/[courseId], /branches/**, /students/** không có RequirePermission ở route | src/app/(app)/courses|branches|students |
| C6 | AdminCourseDetail: Sửa/Gói học/Xóa luôn render (CourseActionButtons không nhận quyền) | AdminCourseDetailScreen.tsx:205-221 |
| C7 | Mapping role→permission không có trong FE | 07-role-permission-matrix.md |

## D. Security / isolation

| # | Vấn đề | Trạng thái |
|---|---|---|
| D1 | Tenant isolation announcement | BE ghi RLS (AnnouncementAccessPolicy.java:21-22) — **UNVERIFIED bằng test chạy thật** |
| D2 | HLV chỉ gửi cho lịch được phân công | BE-OK trong code (AnnouncementAccessPolicy.java:105-115) — VERIFY phạm vi "ACTIVE" theo ngày |
| D3 | Gửi nhầm toàn tenant | Cần xác nhận 2 bước + preview bắt buộc (PROPOSED) |
| D4 | Lộ thông tin cá nhân trong nội dung thủ công | Cảnh báo UX; không có kiểm soát ở BE (UNKNOWN) |
| D5 | Push tap không chuyển context theo contextPersonId | VERIFIED gap FE (grep: contextPersonId chỉ trong DTO) |

## E. Câu hỏi chưa kết luận

- **Q-01** [BACKEND_VERIFICATION_REQUIRED] Học viên "đang học" của CLASS_SESSION gồm những ai (makeup, đã xin nghỉ, học thử)? Backend resolve như thế nào?
- **Q-02** [BACKEND_VERIFICATION_REQUIRED] BRANCH/COURSE/TRAINING_PLAN: định nghĩa "học viên thuộc phạm vi" (ghi danh ACTIVE? có tính khoảng ngày?) — AnnouncementTargetResolver chỉ gọi queries.studentPersonIds
- **Q-03** [BACKEND_VERIFICATION_REQUIRED] Mapping role→permission (HLV có ANNOUNCEMENT_SEND_ASSIGNED, quản lý có SEND_TENANT?) nằm ở seed backend; FE không có dữ liệu
- **Q-04** [UNKNOWN] Route param "studentCode" thực chất là mã học viên hay personId UUID? PersonDetail dùng student?.personId || studentCode (PersonDetailScreen.tsx:120)
- **Q-05** [UNKNOWN] Route /courses/[courseId] và /branches/** không có RequirePermission; sửa/xóa khóa học có gate quyền ở UI không (CourseActionButtons không nhận prop quyền)?
- **Q-06** [UNKNOWN] Khái niệm "kiểm tra cuối khóa" không có entity trong FE; BeltExam không gắn Course. Cần quyết định dùng COURSE/COURSE_SCHEDULE hay thêm entity
- **Q-07** [VERIFIED gap (FE)] Chạm push không đổi context theo contextPersonId (grep: contextPersonId chỉ có ở DTO) — BE guide yêu cầu switch-context trước khi mở chi tiết
- **Q-08** [VERIFIED gap (FE)] ANNOUNCEMENT không có deep link (registry trả null); người nhận chạm vào thông báo mới sẽ không được dẫn tới buổi/khóa liên quan
- **Q-09** [UNVERIFIED] ManualAnnouncementScreen gửi clientRequestId không phải UUID và body roleCodes (deprecated): cần chạy thử với BE để xác nhận lỗi
- **Q-10** [UNKNOWN] Account/courses route gán cứng studentCode="VQ_00123" và enrollmentId fallback "basic-current": đây là dữ liệu mẫu hay có ý đồ? Ảnh hưởng độ tin cậy ID dùng cho target
- **Q-11** [UNKNOWN] Có entity "Sự kiện" độc lập (sự kiện trung tâm)? Không tìm thấy trong FE → UNKNOWN
- **Q-12** [UNVERIFIED] Tenant isolation: BE ghi chú tenant do RLS bảo đảm (AnnouncementAccessPolicy.java:21-22) nhưng chưa kiểm chứng bằng test/dữ liệu
- **Q-13** [PROPOSED] Hạn mức 20 announcement/10 phút/người gửi: UX cho 429 chưa có
- **Q-14** [VERIFIED gap (FE DTO)] SessionResponse thiếu courseScheduleId nên không thể khóa phạm vi "lịch" từ buổi mà không nhờ BE
