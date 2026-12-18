# 08 — Notification Opportunity Matrix (PROPOSED)

Chấm 0–5: nhu cầu nghiệp vụ 30% · rõ phạm vi người nhận 25% · phù hợp ngữ cảnh 20% · giảm thao tác 15% · sẵn sàng dữ liệu 10% → /100. P1 80–100 · P2 60–79 · P3 40–59 · NOT_RECOMMENDED <40. `BLOCKED`/`REQUIRES_VERIFICATION` là cờ độc lập với điểm.

Tổng: 121 màn đã đánh giá · 26 có nhu cầu gửi · P1=6 · P2=7 · P3=13 · NOT_RECOMMENDED=95.

## Danh sách NÊN tích hợp (theo điểm)

- **S-SCHED-TIMETABLE** Thời khóa biểu — P1 98/100 ⚠ REQUIRES_VERIFICATION — Bottom Sheet SessionDetailSheet: nút Bullhorn "Gửi thông báo" ĐÃ CÓ (SessionDetailSheet.tsx:123-136) nhưng onNotify là stub rỗng (SessionScheduleScreen.tsx:285-287) và chưa gate quyền
- **S-SESSION-DETAIL** Chi tiết buổi tập — P1 95/100 ⚠ REQUIRES_VERIFICATION — Nút trong FloatingActionBar của chi tiết buổi (icon Bullhorn, kiểu nút icon 44px như nút xóa ClassSessionDetailScreen.tsx:115-127)
- **S-BRANCH-DETAIL** Chi tiết cơ sở — P1 90/100 ⚠ REQUIRES_VERIFICATION — Nút icon trong FloatingActionBar cạnh Chỉnh sửa/Xóa (BranchDetailScreen.tsx:130-150); gợi ý nhắc gửi thông báo ngay sau khi đổi trạng thái sang MAINTENANCE/CLOSED trong sheet sửa
- **S-NOTIF-INBOX** Hộp thư thông báo — P1 89/100 ⚠ REQUIRES_VERIFICATION — Header Action (HeaderActionButton cạnh nút Lọc, NotificationScreen.tsx:167) chỉ hiện khi capabilities.canSend
- **S-NOTIF-ANNOUNCE** Gửi thông báo thủ công (hiện có) — P1 87/100 ⚠ REQUIRES_VERIFICATION — Đã có: menu "Gửi thông báo thủ công" trong AccountScreen drawer (AccountScreen.tsx:130)
- **S-COURSE-DETAIL** Chi tiết khóa học (quản trị) — P1 84/100 ⚠ REQUIRES_VERIFICATION — Nút icon trong FloatingActionBar (cùng hàng Sửa / Gói học / Xóa, AdminCourseDetailScreen.tsx:206-222)
- **S-PERSON-DETAIL** Chi tiết học viên/HLV — P2 76/100 ⚠ REQUIRES_VERIFICATION — Menu ba chấm hoặc nút icon trong FloatingActionBar (PersonDetailScreen.tsx:255-300)
- **S-BRANCH-SCHEDULES** Khung giờ học của cơ sở — P2 75/100 ⚠ REQUIRES_VERIFICATION — Menu ba chấm/Context menu trên card khung giờ
- **S-COURSE-SCHEDULES** Lịch học của khóa — P2 75/100 ⚠ REQUIRES_VERIFICATION — Menu ba chấm trên card lịch (CourseScheduleListScreen) hoặc bottom sheet hành động
- **S-STUDENT-LIST** Danh sách học viên — P2 72/100 ⚠ REQUIRES_VERIFICATION — Bulk action sau chọn nhiều (chưa có multi-select; có bộ lọc trạng thái/giới/đai ở sheet)
- **S-PLAN-DETAIL** Chi tiết gói học — P2 70/100 ⚠ REQUIRES_VERIFICATION — Nút icon trong FloatingActionBar
- **S-COURSE-ROSTER** Danh sách thành viên khóa học — P2 70/100 ⚠ REQUIRES_VERIFICATION — Bulk Action sau khi chọn nhiều (CHƯA có chế độ chọn nhiều)
- **S-HOME-ACTIVITIES** Tính năng (lưới chức năng) — P2 69/100 ⚠ REQUIRES_VERIFICATION — Thẻ trong lưới ACTIVITIES_GROUPS (activities.constants.tsx) có requiredPermissions
- **S-ADMIN-ROLE-DETAIL** Chi tiết vai trò — P3 59/100 ⚠ REQUIRES_VERIFICATION — Menu ba chấm ở chi tiết vai trò
- **S-COACH-LIST** Danh sách huấn luyện viên — P3 58/100 ⚠ REQUIRES_VERIFICATION — Bulk action
- **S-SESSION-ATTEND** Điểm danh & đánh giá buổi tập — P3 56/100 ⚠ REQUIRES_VERIFICATION — Bulk action sau chọn nhiều học viên (CHƯA có chế độ chọn nhiều ở màn này)
- **S-ENROLL-STUDENT-COURSES** Ghi danh của học viên — P3 55/100 ⚠ REQUIRES_VERIFICATION — Menu ba chấm
- **S-ENROLL-STUDENT-DETAIL** Chi tiết ghi danh của học viên — P3 55/100 ⚠ REQUIRES_VERIFICATION — Menu ba chấm
- **S-ADMIN-POSITION-STAFF** Nhân sự theo chức vụ — P3 54/100 ⚠ REQUIRES_VERIFICATION — Bulk action
- **S-COURSE-PLANS** Gói học của khóa — P3 53/100 ⚠ REQUIRES_VERIFICATION — Menu ba chấm trên card gói
- **S-BRANCH-LIST** Danh sách cơ sở — P3 52/100 ⚠ REQUIRES_VERIFICATION — Bulk action (chưa có multi-select)
- **S-ACCOUNT-DRAWER** Tài khoản (ngăn kéo bên) — P3 51/100 ⚠ REQUIRES_VERIFICATION — Mục menu hiện có (AccountScreen.tsx:130)
- **S-HOME-DASH** Trang chủ — P3 50/100  — Link tới Composer (không nhúng)
- **S-ADMIN-BELTEXAM** Công bố kết quả thi đai — P3 48/100 ⚠ BLOCKED — —
- **S-USER-DETAIL** Chi tiết người dùng — P3 46/100 ⚠ REQUIRES_VERIFICATION — Menu ba chấm
- **S-COURSE-LIST** Danh sách khóa học — P3 44/100 ⚠ REQUIRES_VERIFICATION — Bulk action (chưa có multi-select)

## Ma trận đầy đủ

| Screen ID | Màn hình | Module | Business Context | Context ID | Người tạo | Permission | Target Type | Người nhận | Use Case | UI Entry Point | API Readiness | Data Gap | Security Gap | Score | Priority | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| S-ROOT-ENTRY | Cổng khởi động (redirect theo trạng thái xác thực) | M-AUTH | Route neo cho cold-start/deep link bị từ chối; redirect theo auth status. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân  | — | — | — | — | — | Không phù hợp: Màn khởi động. | — | — | — | — | 0 | NOT_RECOMMENDED | `src/app/index.tsx:1` `src/features/authentication/screens/BootstrapScreen.tsx:1` |
| S-AUTH-LOGIN | Đăng nhập | M-AUTH | Đăng nhập tài khoản. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Xác thực & ngữ cảnh. | — | — | — | — | — | Không phù hợp: Màn xác thực/khởi động: không có đối tượng nghiệp vụ để làm phạm vi người nhận. | — | — | — | — | 0 | NOT_RECOMMENDED | `src/app/(auth)/login.tsx:1` `src/features/authentication/screens/LoginScreen.tsx:1` |
| S-AUTH-FORGOT | Quên mật khẩu | M-AUTH | Khôi phục mật khẩu (OTP). Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Xác thực & ngữ cảnh. | — | — | — | — | — | Không phù hợp: Màn xác thực/khởi động: không có đối tượng nghiệp vụ để làm phạm vi người nhận. | — | — | — | — | 0 | NOT_RECOMMENDED | `src/app/(auth)/forgot-password.tsx:1` `src/features/authentication/screens/ForgotPasswordScreen.tsx:1` |
| S-AUTH-CONTEXT | Chọn ngữ cảnh người dùng | M-AUTH | Chọn person đang hoạt động (học viên/HLV/phụ huynh/quản lý); mode=switch để đổi. Hồ sơ này sinh tự động từ route + component (INFERRED); chư | — | — | — | — | — | Không phù hợp: Màn xác thực/khởi động: không có đối tượng nghiệp vụ để làm phạm vi người nhận. | — | — | — | — | 0 | NOT_RECOMMENDED | `src/app/(context)/select.tsx:1` `src/features/authentication/screens/ContextSelectionScreen.tsx:1` |
| S-HOME-DASH | Trang chủ | M-HOME | Dashboard theo ngữ cảnh người dùng. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Điều hướng | — | Quản lý | ANNOUNCEMENT_SEND_TENANT / _ASSIGNED (BE); FE chưa có hằng số | TENANT | Toàn trung tâm | Quick action phụ | Link tới Composer (không nhúng) |  |  |  | 50 | P3 | `src/app/(app)/(tabs)/index.tsx:1` `src/features/home/screens/HomeScreen.tsx:1` |
| S-SCHED-TIMETABLE | Thời khóa biểu | M-SCHED | Thời khóa biểu theo ngày/tuần. Quản lý/HLV (có một trong OPERATIONAL_CALENDAR_PERMISSIONS) xem lịch vận hành; còn lại và phụ huynh xem lịch  | classSessionId, courseId (ClassSessionCalendarResponse, class-session.dto.ts:57-71) | HLV được phân công; quản lý (SEND_TENANT) | ANNOUNCEMENT_SEND_TENANT / _ASSIGNED (BE); FE chưa có hằng số | CLASS_SESSION | Học viên (và phụ huynh) của buổi đã chọn | HLV báo học viên mang giày thể thao/dụng cụ; báo đổi giờ/địa điểm | Bottom Sheet SessionDetailSheet: nút Bullhorn "Gửi thông báo" ĐÃ CÓ (SessionDetailSheet.tsx:123-136) nhưng onNotify là stub rỗng (SessionScheduleScreen.tsx:285-287) và chưa gate quyền | BE: CLASS_SESSION là target hợp lệ cho ASSIGNED (AnnouncementAccessPolicy.java:30-31,112) | Sheet không có courseScheduleId/danh sách học viên; BE tự resolve | Nút hiện cho mọi vai trò kể cả học viên/phụ huynh (không gate); cần gate theo capabilities + tính phân công ở BE | 98 | P1 / REQUIRES_VERIFICATION | `src/app/(app)/(tabs)/schedule.tsx:1` `src/features/class-session/screens/SessionScheduleScreen/SessionScheduleScreen.tsx:1` |
| S-SCHED-CHECKIN | Quét mã / điểm danh khuôn mặt | M-SCHED | Tab trung tâm: check-in khuôn mặt/QR. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Lịch học | — | — | — | — | — | Không phù hợp: Màn check-in: ngữ cảnh thao tác tức thời. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/(tabs)/check-in.tsx:1` `src/features/check-in/screens/CheckInScreen.tsx:1` |
| S-NOTIF-INBOX | Hộp thư thông báo | M-NOTIF | Hộp thư thông báo của chính người dùng: danh sách, lọc theo loại, đánh dấu đã đọc, badge chưa đọc. Phạm vi: CÁ NHÂN (người nhận). | tenantId (auth store, KHÔNG gửi lên; BE suy ra) | Người có capabilities.canSend (ANNOUNCEMENT_SEND_TENANT/ASSIGNED) | ANNOUNCEMENT_SEND_TENANT / _ASSIGNED (BE); FE chưa có hằng số | TENANT + mọi loại (qua picker /targets) | Toàn trung tâm hoặc nhóm do người gửi chọn (STUDENT/GUARDIAN/STAFF) | Admin tạo thông báo toàn trung tâm; điểm vào chung cho mọi loại target | Header Action (HeaderActionButton cạnh nút Lọc, NotificationScreen.tsx:167) chỉ hiện khi capabilities.canSend | BE sẵn sàng (capabilities/targets/preview/send); FE chưa có client | Chưa có client capabilities/targets; chưa có màn lịch sử/retry | FE hiện không đọc capabilities; gate đang theo role SYSTEM_ADMIN (AccountScreen.tsx:127) | 89 | P1 / REQUIRES_VERIFICATION | `src/app/(app)/(tabs)/notifications.tsx:1` `src/features/notification/screens/NotificationScreen.tsx:1` |
| S-HOME-ACTIVITIES | Tính năng (lưới chức năng) | M-HOME | Hub dẫn tới các chức năng theo quyền/feature flag; có quick actions. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích  | — | Người có capabilities.canSend | ANNOUNCEMENT_SEND_TENANT / _ASSIGNED (BE); FE chưa có hằng số | TENANT/mọi loại | Tùy picker | Thẻ "Gửi thông báo" trong nhóm Vận hành cho người có quyền | Thẻ trong lưới ACTIVITIES_GROUPS (activities.constants.tsx) có requiredPermissions | BE sẵn sàng | ACTIVITIES_GROUPS dùng requiredPermissions kiểu Permission; permission ANNOUNCEMENT_* chưa có trong permissions.ts | Cần đồng bộ permission mới (permissions.ts:14-204 không có ANNOUNCEMENT_*) | 69 | P2 / REQUIRES_VERIFICATION | `src/app/(app)/(tabs)/activities.tsx:1` `src/features/activities/screens/ActivitiesScreen.tsx:1` |
| S-HOME-EXPLORE | Khám phá | M-HOME | Tab ẩn (display:false trong APP_TABS). Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Điều hư | — | — | — | — | — | Không phù hợp: Màn điều hướng chung/hỗ trợ. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/(tabs)/explore.tsx:1` `src/features/explore/screens/ExploreScreen.tsx:1` |
| S-ACCOUNT-DRAWER | Tài khoản (ngăn kéo bên) | M-PEOPLE | Menu tài khoản, đổi hồ sơ, các mục quản trị cho SYSTEM_ADMIN. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từn | — | SYSTEM_ADMIN (hiện tại) | ANNOUNCEMENT_SEND_TENANT / _ASSIGNED (BE); FE chưa có hằng số | TENANT | Toàn trung tâm | Entry phụ đã có; nên đổi gate từ role sang capabilities | Mục menu hiện có (AccountScreen.tsx:130) | BE sẵn sàng |  | Gate theo role string, không theo permission/capabilities | 51 | P3 / REQUIRES_VERIFICATION | `src/app/(app)/account/index.tsx:1` `src/features/user-profile/screens/AccountScreen.tsx:1` |
| S-ACCOUNT-INFO | Thông tin cá nhân | M-PEOPLE | Xem/sửa hồ sơ person đang hoạt động. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Học viên, | — | — | — | — | — | Không phù hợp: Màn thiết lập tài khoản cá nhân: người nhận sẽ chính là người dùng; thông báo bảo mật do hệ thống phát (SECURITY). | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/account/general-info.tsx:1` `src/features/user-profile/screens/GeneralInfoScreen.tsx:1` |
| S-ACCOUNT-PWD | Đổi mật khẩu | M-AUTH | Đổi mật khẩu. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Xác thực & ngữ cảnh. | — | — | — | — | — | Không phù hợp: Màn thiết lập tài khoản cá nhân: người nhận sẽ chính là người dùng; thông báo bảo mật do hệ thống phát (SECURITY). | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/account/change-password.tsx:1` `src/features/authentication/screens/ChangePasswordScreen.tsx:1` |
| S-ACCOUNT-RECOVERY | Email khôi phục | M-AUTH | Thiết lập email khôi phục. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Xác thực & ngữ cảnh | — | — | — | — | — | Không phù hợp: Màn thiết lập tài khoản cá nhân: người nhận sẽ chính là người dùng; thông báo bảo mật do hệ thống phát (SECURITY). | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/account/recovery-email.tsx:1` `src/features/authentication/screens/RecoveryEmailScreen.tsx:1` |
| S-NOTIF-PREFS | Cài đặt thông báo cá nhân | M-NOTIF | Bật/tắt nhóm thông báo + push (GET/PUT /notifications/preferences/mine). Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân t | — | — | — | — | — | Không phù hợp: Màn cấu hình/chi tiết thông báo, không phải điểm tạo nội dung. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/account/notification-preferences.tsx:1` `src/features/notification/screens/NotificationPreferencesScreen.tsx:1` |
| S-NOTIF-POLICY | Cấu hình chính sách thông báo (tenant) | M-NOTIF | Bật/tắt/ghi đè chính sách thông báo theo tenant. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Modul | — | — | — | — | — | Không phù hợp: Màn cấu hình/chi tiết thông báo, không phải điểm tạo nội dung. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/admin/notification-policies.tsx:1` `src/features/notification/screens/TenantNotificationPolicyScreen.tsx:1` |
| S-NOTIF-ANNOUNCE | Gửi thông báo thủ công (hiện có) | M-NOTIF | Form gửi thông báo thủ công hiện có: tiêu đề, nội dung, khẩn, ô vai trò dạng text, Xem trước (số người nhận), Gửi ngay. Phạm vi: TENANT hoặc | — | SYSTEM_ADMIN (gate ở menu) | ANNOUNCEMENT_SEND_TENANT / _ASSIGNED (BE); FE chưa có hằng số | ROLE (roleCodes) — màn hiện chỉ hỗ trợ roleCodes tự nhập | Role code nhập tay hoặc toàn trung tâm khi để trống | Màn gửi thủ công hiện có — nền tảng để nâng cấp thành Composer | Đã có: menu "Gửi thông báo thủ công" trong AccountScreen drawer (AccountScreen.tsx:130) | FE gọi /notifications/announcements/{preview,send} với body {title, body, urgent, clientRequestId, roleCodes} — dùng trường roleCodes mà BE guide ghi deprecated; chưa dùng targets/audiences | Không có picker target; roleCsv là ô nhập tay (ManualAnnouncementScreen.tsx:96-101); clientRequestId dạng "ann-<time>-<rand>" (dòng 27-29) KHÔNG phải UUID trong khi BE bắt buộc UUID | Gate chỉ ở menu theo role SYSTEM_ADMIN; route /admin/announcements không có RequirePermission | 87 | P1 / REQUIRES_VERIFICATION | `src/app/(app)/admin/announcements.tsx:1` `src/features/notification/screens/ManualAnnouncementScreen.tsx:1` |
| S-NOTIF-DETAIL | Chi tiết thông báo | M-NOTIF | Xem nội dung + điều hướng tới đối tượng liên quan (registry). Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từn | — | — | — | — | — | Không phù hợp: Màn cấu hình/chi tiết thông báo, không phải điểm tạo nội dung. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/notifications/[notificationRecipientId].tsx:1` `src/features/notification/screens/NotificationDetailScreen.tsx:1` |
| S-ACCOUNT-DEVFEAT | Tính năng phát triển (feature flags) | M-ADMIN | Danh mục tính năng đang phát triển, chỉ SYSTEM_ADMIN. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng.  | — | — | — | — | — | Không phù hợp: Màn thiết lập tài khoản cá nhân: người nhận sẽ chính là người dùng; thông báo bảo mật do hệ thống phát (SECURITY). | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/account/development-features/index.tsx:1` `src/features/activities/screens/DevelopmentFeaturesScreen.tsx:1` |
| S-ACCOUNT-DEVFEAT-ID | Tính năng phát triển (theo id) | M-ADMIN | Cùng DevelopmentFeaturesScreen với tham số id. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: | — | — | — | — | — | Không phù hợp: Màn thiết lập tài khoản cá nhân: người nhận sẽ chính là người dùng; thông báo bảo mật do hệ thống phát (SECURITY). | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/account/development-features/[id].tsx:1` `src/features/activities/screens/DevelopmentFeaturesScreen.tsx:1` |
| S-ENROLL-MYCOURSES | Khóa học của tôi (ghi danh) | M-ENROLL | Danh sách ghi danh của người dùng (route gán cứng studentCode="VQ_00123"). Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân | — | — | — | — | — | Không phù hợp: Đối tượng cá nhân hóa; sự kiện hệ thống đã phủ. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/account/courses/index.tsx:1` `src/features/student-enrollment/screens/StudentCoursesScreen.tsx:1` |
| S-ENROLL-MYCOURSE-DETAIL | Chi tiết ghi danh của tôi | M-COURSE | CourseDetailScreen context=account (gán cứng studentCode). Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng d | — | — | — | — | — | Không phù hợp: Đối tượng cá nhân hóa; sự kiện hệ thống đã phủ. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/account/courses/[enrollmentId]/index.tsx:1` `src/features/course/screens/CourseDetailScreen.tsx:1` |
| S-COURSE-REGISTER-ME | Đăng ký gói học (tài khoản) | M-COURSE | Đăng ký gói học cho bản thân. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Khóa học, gói họ | — | — | — | — | — | Không phù hợp: Màn đăng ký/thương mại: người nhận là chính người dùng. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/account/course-registration/index.tsx:1` `src/features/student-commerce/screens/TrainingPlanRegistrationScreen.tsx:1` |
| S-LEAVE-NEW | Tạo đơn xin nghỉ | M-LEAVE | Học viên/phụ huynh xin nghỉ một buổi. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Đơn xin  | — | — | — | — | — | Không phù hợp: Đơn nghỉ đã có sự kiện hệ thống LEAVE_REQUEST_*; thông báo thủ công không phù hợp ngữ cảnh duyệt. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/account/leave-requests/new.tsx:1` `src/features/leave-request/screens/StudentLeaveRequestScreen.tsx:1` |
| S-LEAVE-DETAIL | Chi tiết đơn xin nghỉ | M-LEAVE | Xem/hủy/duyệt đơn. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Đơn xin nghỉ. | — | — | — | — | — | Không phù hợp: Đơn nghỉ đã có sự kiện hệ thống LEAVE_REQUEST_*; thông báo thủ công không phù hợp ngữ cảnh duyệt. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/account/leave-requests/[leaveRequestId].tsx:1` `src/features/leave-request/screens/LeaveRequestDetailScreen.tsx:1` |
| S-WALLET-TOPUP-ME | Nạp ví (yêu cầu) | M-WALLET | TopUpScreen mode=GUARDIAN_REQUEST. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Ví & thanh  | — | — | — | — | — | Không phù hợp: Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/account/top-up/index.tsx:1` `src/features/wallet/screens/TopUpScreen.tsx:1` |
| S-WALLET-ME | Ví của tôi | M-WALLET | Số dư ví. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Ví & thanh toán. | — | — | — | — | — | Không phù hợp: Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/account/wallet/index.tsx:1` `src/features/wallet/screens/WalletScreen.tsx:1` |
| S-WALLET-PENDING-ME | Yêu cầu nạp chờ duyệt (của tôi) | M-WALLET | Danh sách yêu cầu nạp chờ. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Ví & thanh toán. | — | — | — | — | — | Không phù hợp: Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/account/wallet/pending-requests/index.tsx:1` `src/features/wallet/screens/PendingTopUpRequestsScreen.tsx:1` |
| S-WALLET-GUIDE | Hướng dẫn nạp tiền | M-WALLET | Hướng dẫn tĩnh. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Ví & thanh toán. | — | — | — | — | — | Không phù hợp: Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/account/wallet/top-up-guide/index.tsx:1` `src/features/wallet/screens/TopUpGuideScreen.tsx:1` |
| S-WALLET-TXN-ME | Giao dịch ví của tôi | M-WALLET | Lịch sử giao dịch. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Ví & thanh toán. | — | — | — | — | — | Không phù hợp: Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/account/wallet/transactions/index.tsx:1` `src/features/wallet-transaction/screens/WalletTransactionsScreen.tsx:1` |
| S-WALLET-REVIEW-LIST | Duyệt yêu cầu nạp tiền | M-WALLET | Danh sách yêu cầu nạp cho nhân sự duyệt. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Ví &  | — | — | — | — | — | Không phù hợp: Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/wallet/top-up-requests/index.tsx:1` |
| S-WALLET-REVIEW-DETAIL | Chi tiết yêu cầu nạp tiền | M-WALLET | Duyệt/từ chối yêu cầu. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Ví & thanh toán. | — | — | — | — | — | Không phù hợp: Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/wallet/top-up-requests/[requestId].tsx:1` `src/features/wallet/screens/TopUpRequestReviewDetailScreen.tsx:1` |
| S-ADMIN-BELTEXAM | Công bố kết quả thi đai | M-ADMIN | Công bố kết quả kỳ thi đai (đơn lẻ/hàng loạt); mục menu chỉ SYSTEM_ADMIN. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân  | beltExamId (nội bộ màn) | Quản lý | ANNOUNCEMENT_SEND_TENANT / _ASSIGNED (BE); FE chưa có hằng số | KHÔNG CÓ target BELT_EXAM | Thí sinh | Báo lịch kiểm tra/thi đai | — | BE không có AnnouncementTargetType cho BELT_EXAM; công bố kết quả đã phát BELT_EXAM_RESULT_PUBLISHED | Thiếu target type |  | 48 | P3 / BLOCKED | `src/app/(app)/admin/belt-exams.tsx:1` `src/features/belt-exam/screens/BeltExamPublishScreen.tsx:1` |
| S-ADMIN-DEVICES | Thiết bị & cảnh báo | M-ADMIN | Quản lý thiết bị IoT/kiosk. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống  | — | — | — | — | — | Không phù hợp: Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/admin/devices.tsx:1` `src/features/device-management/screens/DeviceManagementScreen.tsx:1` |
| S-ADMIN-DEVICE-EDIT | Sửa thiết bị | M-ADMIN | Sửa thông tin thiết bị. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBA | — | — | — | — | — | Không phù hợp: Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/admin/devices/[deviceId]/edit.tsx:1` `src/features/device-management/screens/DeviceEditScreen.tsx:1` |
| S-ADMIN-KNOW | Kho tri thức (catalog) | M-ADMIN | Danh mục form tri thức. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBA | — | — | — | — | — | Không phù hợp: Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/admin/knowledge/index.tsx:1` `src/features/knowledge/screens/KnowledgeCatalogScreen.tsx:1` |
| S-ADMIN-KNOW-FORM | Biểu mẫu tri thức | M-ADMIN | Form theo formType. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, t | — | — | — | — | — | Không phù hợp: Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/admin/knowledge/[formType].tsx:1` `src/features/knowledge/screens/KnowledgeFormScreen.tsx:1` |
| S-LEAVE-REVIEW | Duyệt đơn xin nghỉ | M-LEAVE | Danh sách đơn cần duyệt. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Đơn xin nghỉ. | — | — | — | — | — | Không phù hợp: Đơn nghỉ đã có sự kiện hệ thống LEAVE_REQUEST_*; thông báo thủ công không phù hợp ngữ cảnh duyệt. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/admin/leave-requests/index.tsx:1` `src/features/leave-request/screens/AdminLeaveRequestsScreen.tsx:1` |
| S-ADMIN-ROLES | Vai trò | M-ADMIN | Danh sách vai trò. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, th | — | — | — | — | — | Không phù hợp: Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/admin/roles/index.tsx:1` `src/features/roles/screens/RoleAdministrationScreens.tsx:1` |
| S-ADMIN-ROLE-CREATE | Tạo vai trò | M-ADMIN | Tạo vai trò. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, thiết bị | — | — | — | — | — | Không phù hợp: Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/admin/roles/create.tsx:1` `src/features/roles/screens/RoleAdministrationScreens.tsx:1` |
| S-ADMIN-ROLE-DETAIL | Chi tiết vai trò | M-ADMIN | Chi tiết vai trò theo roleCode. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ th | roleCode (route param) | SEND_TENANT | ANNOUNCEMENT_SEND_TENANT / _ASSIGNED (BE); FE chưa có hằng số | ROLE (role code) | Mọi user có vai trò | Nhóm theo vai trò | Menu ba chấm ở chi tiết vai trò | ROLE dùng role code (BE guide §4.1) |  | Màn cấu hình RBAC không phải ngữ cảnh vận hành | 59 | P3 / REQUIRES_VERIFICATION | `src/app/(app)/admin/roles/[roleCode]/index.tsx:1` `src/features/roles/screens/RoleAdministrationScreens.tsx:1` |
| S-ADMIN-ROLE-EDIT | Sửa vai trò | M-ADMIN | Sửa vai trò. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, thiết bị | — | — | — | — | — | Không phù hợp: Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/admin/roles/[roleCode]/edit.tsx:1` `src/features/roles/screens/RoleAdministrationScreens.tsx:1` |
| S-ADMIN-ROLE-PERMS | Quyền của vai trò | M-ADMIN | Gán permission cho vai trò. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống  | — | — | — | — | — | Không phù hợp: Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/admin/roles/[roleCode]/permissions.tsx:1` `src/features/roles/screens/RoleAdministrationScreens.tsx:1` |
| S-ADMIN-PERMS | Danh mục quyền | M-ADMIN | RoleListScreen initialTab=permissions. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản tr | — | — | — | — | — | Không phù hợp: Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/admin/permissions/index.tsx:1` `src/features/roles/screens/RoleAdministrationScreens.tsx:1` |
| S-ADMIN-PERM-EDIT | Sửa quyền | M-ADMIN | Sửa permission. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, thiết | — | — | — | — | — | Không phù hợp: Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/admin/permissions/[permissionId]/edit.tsx:1` `src/features/permissions/screens/PermissionAdministrationScreens.tsx:1` |
| S-ADMIN-POSITIONS | Chức vụ | M-ADMIN | Danh sách chức vụ. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, th | — | — | — | — | — | Không phù hợp: Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/admin/positions/index.tsx:1` `src/features/position/screens/PositionAdministrationScreens.tsx:1` |
| S-ADMIN-POSITION-CREATE | Tạo chức vụ | M-ADMIN | Tạo chức vụ. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, thiết bị | — | — | — | — | — | Không phù hợp: Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/admin/positions/create.tsx:1` `src/features/position/screens/PositionAdministrationScreens.tsx:1` |
| S-ADMIN-POSITION-DETAIL | Chi tiết chức vụ | M-ADMIN | Chi tiết chức vụ. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, thi | — | — | — | — | — | Không phù hợp: Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/admin/positions/[positionId]/index.tsx:1` `src/features/position/screens/PositionAdministrationScreens.tsx:1` |
| S-ADMIN-POSITION-EDIT | Sửa chức vụ | M-ADMIN | Sửa chức vụ. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, thiết bị | — | — | — | — | — | Không phù hợp: Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/admin/positions/[positionId]/edit.tsx:1` `src/features/position/screens/PositionAdministrationScreens.tsx:1` |
| S-ADMIN-POSITION-STAFF | Nhân sự theo chức vụ | M-ADMIN | Danh sách nhân sự thuộc chức vụ. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ t | positionId, personId | SEND_TENANT | ANNOUNCEMENT_SEND_TENANT / _ASSIGNED (BE); FE chưa có hằng số | PERSON (nhiều, STAFF) | Nhân sự theo chức vụ | Nhóm theo chức vụ (BE không có target POSITION) | Bulk action | KHÔNG có target type POSITION | Phải chọn PERSON thủ công |  | 54 | P3 / REQUIRES_VERIFICATION | `src/app/(app)/admin/positions/[positionId]/staff.tsx:1` `src/features/position/screens/PositionAdministrationScreens.tsx:1` |
| S-USER-LIST | Người dùng | M-PEOPLE | Danh sách tài khoản. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Học viên, HLV & tài khoản | — | — | — | — | — | Không phù hợp: Quản trị tài khoản; không phải ngữ cảnh vận hành. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/admin/users/index.tsx:1` `src/features/user/screens/UserListScreen.tsx:1` |
| S-USER-CREATE | Tạo người dùng | M-PEOPLE | Tạo tài khoản. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Học viên, HLV & tài khoản. | — | — | — | — | — | Không phù hợp: Quản trị tài khoản; không phải ngữ cảnh vận hành. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/admin/users/create.tsx:1` `src/features/user/screens/UserCreateScreen.tsx:1` |
| S-USER-DETAIL | Chi tiết người dùng | M-PEOPLE | Chi tiết tài khoản. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Học viên, HLV & tài khoản. | userId | SEND_TENANT | ANNOUNCEMENT_SEND_TENANT / _ASSIGNED (BE); FE chưa có hằng số | USER | Một tài khoản | Nhắn riêng tài khoản (nhân sự) | Menu ba chấm | USER hợp lệ (audience DIRECT nội bộ) |  |  | 46 | P3 / REQUIRES_VERIFICATION | `src/app/(app)/admin/users/[userId]/index.tsx:1` `src/features/user/screens/UserDetailScreen.tsx:1` |
| S-USER-EDIT | Sửa người dùng | M-PEOPLE | Sửa tài khoản. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Học viên, HLV & tài khoản. | — | — | — | — | — | Không phù hợp: Quản trị tài khoản; không phải ngữ cảnh vận hành. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/admin/users/[userId]/edit.tsx:1` `src/features/user/screens/UserEditScreen.tsx:1` |
| S-USER-PROFILES | Hồ sơ liên kết của người dùng | M-PEOPLE | Các person liên kết (user-person). Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Học viên, H | — | — | — | — | — | Không phù hợp: Quản trị tài khoản; không phải ngữ cảnh vận hành. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/admin/users/[userId]/profiles.tsx:1` `src/features/user/screens/UserProfilesScreen.tsx:1` |
| S-USER-ROLES | Vai trò của người dùng | M-PEOPLE | Gán vai trò cho user. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Học viên, HLV & tài khoả | — | — | — | — | — | Không phù hợp: Quản trị tài khoản; không phải ngữ cảnh vận hành. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/admin/users/[userId]/roles.tsx:1` `src/features/user/screens/UserRolesScreen.tsx:1` |
| S-PLAN-DETAIL | Chi tiết gói học | M-COURSE | Chi tiết gói học (TrainingPlan): giá, thời hạn, số buổi, add-on, trạng thái. Phạm vi: GÓI. | trainingPlanId (route param), course.courseId | Quản lý | ANNOUNCEMENT_SEND_TENANT / _ASSIGNED (BE); FE chưa có hằng số | TRAINING_PLAN | Học viên đang theo gói (BE resolve, cần xác minh định nghĩa "đang theo") | Báo thay đổi giá/quyền lợi của gói | Nút icon trong FloatingActionBar | TRAINING_PLAN có trong resolver (AnnouncementTargetResolver.java:171) |  | SEND_TENANT | 70 | P2 / REQUIRES_VERIFICATION | `src/app/(app)/admin/training-plans/[trainingPlanId]/index.tsx:1` `src/features/training-plan/screens/TrainingPlanDetailScreen.tsx:1` |
| S-PLAN-ADDONS | Cấu hình add-on gói học | M-COURSE | Quản lý add-on. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Khóa học, gói học & đăng ký. | — | — | — | — | — | Không phù hợp: Cấu hình gói; ít nhu cầu gửi. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/admin/training-plans/[trainingPlanId]/addons.tsx:1` `src/features/training-plan/screens/TrainingPlanConfigurationScreen.tsx:1` |
| S-ENROLL-SCHEDULE | Lịch của ghi danh (admin) | M-ENROLL | Xem/sửa lịch học theo ghi danh. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Ghi danh học v | — | — | — | — | — | Không phù hợp: Đối tượng cá nhân hóa; sự kiện hệ thống đã phủ. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/admin/student-enrollment-schedules/[enrollmentId].tsx:1` `src/features/student-enrollment-schedule/screens/StudentEnrollmentScheduleScreen.tsx:1` |
| S-BRANCH-LIST | Danh sách cơ sở | M-BRANCH | Danh sách cơ sở + thêm cơ sở. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Cơ sở. | branchId từng item | Quản lý | ANNOUNCEMENT_SEND_TENANT / _ASSIGNED (BE); FE chưa có hằng số | BRANCH (nhiều) | Các cơ sở đã chọn | Gửi chung nhiều cơ sở | Bulk action (chưa có multi-select) | BE sẵn sàng | Không có multi-select |  | 52 | P3 / REQUIRES_VERIFICATION | `src/app/(app)/branches/index.tsx:1` `src/features/branch/screens/BranchListScreen.tsx:1` |
| S-BRANCH-DETAIL | Chi tiết cơ sở | M-BRANCH | Hồ sơ cơ sở/phòng tập: địa chỉ, hotline, trạng thái vận hành (Đang hoạt động/Đang bảo trì/Đã đóng cửa), khung giờ học, thiết bị (coming soon | branchId (route param, Number) | Quản lý (SEND_TENANT) | ANNOUNCEMENT_SEND_TENANT / _ASSIGNED (BE); FE chưa có hằng số | BRANCH (id kiểu số/Long) | Học viên/phụ huynh của các lớp tại cơ sở (BE resolve — cần xác minh), STAFF nếu cần | Quản lý báo tạm đóng phòng tập (status MAINTENANCE/CLOSED) | Nút icon trong FloatingActionBar cạnh Chỉnh sửa/Xóa (BranchDetailScreen.tsx:130-150); gợi ý nhắc gửi thông báo ngay sau khi đổi trạng thái sang MAINTENANCE/CLOSED trong sheet sửa | BE: BRANCH hợp lệ, id kiểu số (BE guide §4.1) | FE dùng branchId:number (BranchResponse), khớp BE; chưa có số học viên theo cơ sở | Chỉ SEND_TENANT; BRANCH không nằm trong ASSIGNED | 90 | P1 / REQUIRES_VERIFICATION | `src/app/(app)/branches/[branchId]/index.tsx:1` `src/features/branch/screens/BranchDetailScreen.tsx:1` |
| S-BRANCH-SCHEDULES | Khung giờ học của cơ sở | M-BRANCH | Danh sách khung giờ học định kỳ (ClassSchedule: thứ, giờ, địa điểm, trạng thái) của một cơ sở. Phạm vi: KHUNG GIỜ. | branchId, scheduleId (ClassScheduleResponse.scheduleId) | Quản lý | ANNOUNCEMENT_SEND_TENANT / _ASSIGNED (BE); FE chưa có hằng số | CLASS_SCHEDULE | Học viên thuộc khung giờ (BE resolve) | Báo đổi/hủy khung giờ định kỳ | Menu ba chấm/Context menu trên card khung giờ | CLASS_SCHEDULE có trong resolver (AnnouncementTargetResolver.java:171) |  | SEND_TENANT | 75 | P2 / REQUIRES_VERIFICATION | `src/app/(app)/branches/[branchId]/class-schedules/index.tsx:1` `src/features/class-schedule/screens/BranchClassScheduleListScreen.tsx:1` |
| S-CHAT | Chat 1-1 | M-CHAT | Chat với peer (peerId). Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Chat. | — | — | — | — | — | Không phù hợp: Màn khởi động. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/chat/[peerId].tsx:1` `src/features/chat/screens/ChatScreen.tsx:1` |
| S-SESSION-DETAIL | Chi tiết buổi tập | M-SCHED | Chi tiết một buổi tập cụ thể (ClassSession) của một khóa. Đối tượng chính: buổi tập; phụ: khóa học, HLV chính, tiến độ học, sức chứa. Phạm v | classSessionId (route param), courseId (SessionResponse.course.courseId), primaryCoach.personId | HLV được phân công (primaryCoach) hoặc quản lý | ANNOUNCEMENT_SEND_TENANT / _ASSIGNED (BE); FE chưa có hằng số | CLASS_SESSION | Học viên + phụ huynh của buổi (BE resolve) | HLV báo mang giày thể thao; báo thay đổi nội dung buổi | Nút trong FloatingActionBar của chi tiết buổi (icon Bullhorn, kiểu nút icon 44px như nút xóa ClassSessionDetailScreen.tsx:115-127) | BE sẵn sàng với CLASS_SESSION | SessionResponse không có courseScheduleId, danh sách học viên, trạng thái học viên; FE không đếm được người nhận | Quyền xem (CLASS_SESSION_READ route guard) ≠ quyền gửi; cần capabilities + BE kiểm tra phân công | 95 | P1 / REQUIRES_VERIFICATION | `src/app/(app)/class-sessions/[classSessionId].tsx:1` `src/features/class-session/screens/ClassSessionDetailScreen.tsx:1` |
| S-SESSION-ATTEND | Điểm danh & đánh giá buổi tập | M-SCHED | HLV điểm danh và đánh giá từng học viên trong một buổi; mở quét khuôn mặt; thêm điểm danh bổ sung/học thử. Phạm vi: học viên TRONG buổi. | classSessionId, personId từng học viên | HLV | ANNOUNCEMENT_SEND_TENANT / _ASSIGNED (BE); FE chưa có hằng số | PERSON (nhiều) hoặc CLASS_SESSION | Học viên đã chọn trong danh sách điểm danh | Nhắc học viên vắng/đến muộn (bulk sau khi chọn) | Bulk action sau chọn nhiều học viên (CHƯA có chế độ chọn nhiều ở màn này) | PERSON là target hợp lệ cho ASSIGNED nếu học viên thuộc lịch phân công (AnnouncementAccessPolicy.java:115) | Không có multi-select | Trùng sự kiện hệ thống ATTENDANCE_* / STUDENT_CONSECUTIVE_ABSENCE | 56 | P3 / REQUIRES_VERIFICATION | `src/app/(app)/class-sessions/[classSessionId]/attendance.tsx:1` `src/features/session-attendance/screens/SessionAttendanceScreen.tsx:1` |
| S-SESSION-SUPP | Điểm danh bổ sung (theo buổi) | M-SCHED | Thêm học viên/lead vào buổi. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Lịch học, buổi tậ | — | — | — | — | — | Không phù hợp: Màn phụ của buổi tập (bổ sung/học thử): đối tượng là lead/thủ tục, không phải nhóm người nhận. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/class-sessions/[classSessionId]/supplement-attendance.tsx:1` `src/features/session-attendance/screens/SupplementSessionAttendanceScreen.tsx:1` |
| S-SESSION-SUPP-GLOBAL | Điểm danh bổ sung (không gắn buổi) | M-SCHED | Cùng component, classSessionId tùy chọn. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Lịch  | — | — | — | — | — | Không phù hợp: Màn phụ của buổi tập (bổ sung/học thử): đối tượng là lead/thủ tục, không phải nhóm người nhận. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/class-sessions/supplement-attendance.tsx:1` `src/features/session-attendance/screens/SupplementSessionAttendanceScreen.tsx:1` |
| S-SESSION-TRIAL | Học viên học thử của buổi | M-SCHED | Danh sách đăng ký học thử trong buổi. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Lịch học | — | — | — | — | — | Không phù hợp: Màn phụ của buổi tập (bổ sung/học thử): đối tượng là lead/thủ tục, không phải nhóm người nhận. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/class-sessions/[classSessionId]/trial-students.tsx:1` `src/features/session-attendance/screens/SessionTrialStudentsScreen.tsx:1` |
| S-HIST-STUDENT | Lịch sử điểm danh học viên | M-SCHED | Lịch sử chuyên cần học viên. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Lịch học, buổi tậ | — | — | — | — | — | Không phù hợp: Màn lịch sử chỉ đọc; thông báo chuyên cần do hệ thống sinh. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/history/student.tsx:1` `src/features/attendance-history/screens/AttendanceHistoryScreen.tsx:1` |
| S-HIST-COACH | Lịch sử chấm công HLV | M-SCHED | Lịch sử timesheet HLV. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Lịch học, buổi tập & đi | — | — | — | — | — | Không phù hợp: Màn lịch sử chỉ đọc; thông báo chuyên cần do hệ thống sinh. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/history/coach.tsx:1` `src/features/attendance-history/screens/AttendanceHistoryScreen.tsx:1` |
| S-HIST-TRIAL | Lịch sử học thử | M-SCHED | Lịch sử học thử theo lead. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Lịch học, buổi tập  | — | — | — | — | — | Không phù hợp: Màn lịch sử chỉ đọc; thông báo chuyên cần do hệ thống sinh. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/history/trial.tsx:1` `src/features/attendance-history/screens/AttendanceHistoryScreen.tsx:1` |
| S-COACH-LIST | Danh sách huấn luyện viên | M-PEOPLE | Danh sách HLV. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Học viên, HLV & tài khoản. | personId từng HLV | Quản lý (SEND_TENANT) | ANNOUNCEMENT_SEND_TENANT / _ASSIGNED (BE); FE chưa có hằng số | PERSON (STAFF) | Nhóm HLV đã chọn | Thông báo họp/đổi lịch cho HLV | Bulk action | STAFF audience chỉ SEND_TENANT | Không có multi-select | HLV không được gửi cho HLV (ASSIGNED chỉ STUDENT/GUARDIAN) | 58 | P3 / REQUIRES_VERIFICATION | `src/app/(app)/coaches/index.tsx:1` `src/features/coach/screens/CoachListScreen.tsx:1` |
| S-STUDENT-LIST | Danh sách học viên | M-PEOPLE | Danh sách học viên có tìm kiếm, bộ lọc trạng thái/giới tính/đai. Phạm vi: nhóm học viên. | personId từng học viên (item) | Quản lý | ANNOUNCEMENT_SEND_TENANT / _ASSIGNED (BE); FE chưa có hằng số | PERSON (nhiều) / ROLE | Nhóm học viên đã chọn | Người có quyền gửi cho nhóm học viên cụ thể | Bulk action sau chọn nhiều (chưa có multi-select; có bộ lọc trạng thái/giới/đai ở sheet) | maxTargets=50 | Chọn nhiều + chọn theo bộ lọc chưa có; BE không có target "theo bộ lọc" |  | 72 | P2 / REQUIRES_VERIFICATION | `src/app/(app)/students/index.tsx:1` `src/features/student/screens/StudentListScreen.tsx:1` |
| S-PERSON-CREATE | Thêm học viên/HLV | M-PEOPLE | PersonCreateScreen kind=student\|coach. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Học viê | — | — | — | — | — | Không phù hợp: Quản trị tài khoản liên kết; không phải ngữ cảnh gửi. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/students/create.tsx:1` `src/features/person/screens/PersonCreateScreen.tsx:1` |
| S-PERSON-DETAIL | Chi tiết học viên/HLV | M-PEOPLE | Hồ sơ person (học viên hoặc HLV theo personType): thông tin, ví, ghi danh, lịch sử điểm danh, tài khoản liên kết. Phạm vi: CÁ NHÂN. | studentCode (route; thực tế dùng làm personId — xem ghi chú), personType | Quản lý; HLV nếu học viên thuộc lịch được phân công | ANNOUNCEMENT_SEND_TENANT / _ASSIGNED (BE); FE chưa có hằng số | PERSON | Học viên (và phụ huynh) hoặc HLV (khi personType=coach, audience STAFF → cần SEND_TENANT) | Nhắn riêng học viên: nhắc đóng phí, báo kết quả | Menu ba chấm hoặc nút icon trong FloatingActionBar (PersonDetailScreen.tsx:255-300) | PERSON hợp lệ | Route param tên studentCode nhưng được dùng như personId ở /students/${studentCode}/users (route users/index.tsx:25-31) → cần xác minh studentCode có phải UUID personId | ASSIGNED chỉ cho học viên thuộc lịch mình | 76 | P2 / REQUIRES_VERIFICATION | `src/app/(app)/students/[studentCode]/index.tsx:1` `src/features/person/screens/PersonDetailScreen.tsx:1` |
| S-PERSON-USERS | Tài khoản của person | M-PEOPLE | Tài khoản user liên kết person. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Học viên, HLV  | — | — | — | — | — | Không phù hợp: Quản trị tài khoản liên kết; không phải ngữ cảnh gửi. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/students/[studentCode]/users/index.tsx:1` `src/features/user/screens/PersonUserAccountsScreen.tsx:1` |
| S-ENROLL-STUDENT-COURSES | Ghi danh của học viên | M-ENROLL | Danh sách ghi danh của một person. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Ghi danh họ | personId, enrollmentId | Quản lý | ANNOUNCEMENT_SEND_TENANT / _ASSIGNED (BE); FE chưa có hằng số | PERSON | Học viên | Nhắc gia hạn gói thủ công | Menu ba chấm | PERSON hợp lệ |  | Trùng RENEWAL_REMINDER của hệ thống | 55 | P3 / REQUIRES_VERIFICATION | `src/app/(app)/students/[studentCode]/courses/index.tsx:1` `src/features/student-enrollment/screens/StudentCoursesScreen.tsx:1` |
| S-ENROLL-STUDENT-DETAIL | Chi tiết ghi danh của học viên | M-COURSE | CourseDetailScreen context=admin-student. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Khóa | personId, enrollmentId | Quản lý | ANNOUNCEMENT_SEND_TENANT / _ASSIGNED (BE); FE chưa có hằng số | PERSON | Học viên | Nhắc trong chi tiết ghi danh | Menu ba chấm | PERSON hợp lệ | Route fallback studentCode "VQ_00123"/enrollmentId "basic-current" (không dùng làm target) |  | 55 | P3 / REQUIRES_VERIFICATION | `src/app/(app)/students/[studentCode]/courses/[enrollmentId]/index.tsx:1` `src/features/course/screens/CourseDetailScreen.tsx:1` |
| S-COURSE-REGISTER-STUDENT | Đăng ký gói cho học viên | M-COURSE | Nhân sự đăng ký gói học giúp học viên. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Khóa họ | — | — | — | — | — | Không phù hợp: Màn đăng ký/thương mại: người nhận là chính người dùng. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/students/[studentCode]/course-registration/index.tsx:1` `src/features/student-commerce/screens/TrainingPlanRegistrationScreen.tsx:1` |
| S-WALLET-TOPUP-STAFF | Nạp tiền trực tiếp cho học viên | M-WALLET | TopUpScreen mode=STAFF_DIRECT. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Ví & thanh toán | — | — | — | — | — | Không phù hợp: Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/students/[studentCode]/top-up/index.tsx:1` `src/features/wallet/screens/TopUpScreen.tsx:1` |
| S-WALLET-STUDENT | Ví của học viên | M-WALLET | WalletScreen context=admin-student. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Ví & thanh | — | — | — | — | — | Không phù hợp: Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/students/[studentCode]/wallet/index.tsx:1` `src/features/wallet/screens/WalletScreen.tsx:1` |
| S-WALLET-PENDING-STUDENT | Yêu cầu nạp chờ của học viên | M-WALLET | Yêu cầu chờ theo học viên. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Ví & thanh toán. | — | — | — | — | — | Không phù hợp: Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/students/[studentCode]/wallet/pending-requests/index.tsx:1` `src/features/wallet/screens/PendingTopUpRequestsScreen.tsx:1` |
| S-WALLET-TXN-STUDENT | Giao dịch ví học viên | M-WALLET | Giao dịch theo học viên. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Ví & thanh toán. | — | — | — | — | — | Không phù hợp: Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/students/[studentCode]/wallet/transactions/index.tsx:1` `src/features/wallet-transaction/screens/WalletTransactionsScreen.tsx:1` |
| S-COURSE-LIST | Danh sách khóa học | M-COURSE | Catalog khóa học (CRUD nếu có quyền; chế độ mine/explore nếu chỉ đọc). Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tíc | courseId (từng item) | Quản lý | ANNOUNCEMENT_SEND_TENANT / _ASSIGNED (BE); FE chưa có hằng số | COURSE (nhiều) | Học viên các khóa đã chọn | Gửi chung cho nhiều khóa | Bulk action (chưa có multi-select) | BE sẵn sàng | Không có multi-select | SEND_TENANT | 44 | P3 / REQUIRES_VERIFICATION | `src/app/(app)/courses/index.tsx:1` `src/features/course/screens/CourseScreen.tsx:1` |
| S-COURSE-DETAIL | Chi tiết khóa học (quản trị) | M-COURSE | Hồ sơ khóa học dưới góc quản trị: lịch học (CourseSchedule), HLV, trợ giảng, học viên, gói học. Phạm vi: KHÓA (tập các CourseSchedule). | courseId (route param, có fallback "basic"), courseSchedules[].courseScheduleId | Quản lý; HLV chính (chỉ qua COURSE_SCHEDULE được phân công) | ANNOUNCEMENT_SEND_TENANT / _ASSIGNED (BE); FE chưa có hằng số | COURSE (cần SEND_TENANT) hoặc COURSE_SCHEDULE (ASSIGNED) | Học viên/phụ huynh đang học khóa; HLV/trợ giảng khi audience STAFF (chỉ SEND_TENANT) | Quản lý báo kế hoạch kiểm tra cuối khóa; báo lịch/nội quy khóa | Nút icon trong FloatingActionBar (cùng hàng Sửa / Gói học / Xóa, AdminCourseDetailScreen.tsx:206-222) | BE: COURSE hợp lệ cho SEND_TENANT; ASSIGNED chỉ COURSE_SCHEDULE/CLASS_SESSION/PERSON (AnnouncementAccessPolicy.java:30-31) | Khái niệm "kiểm tra cuối khóa" không có entity (BeltExam là entity gần nhất, không gắn Course) | Route courses/[courseId] không có RequirePermission (src/app/(app)/courses/[courseId]/index.tsx); FloatingActionBar sửa/xóa không gate theo quyền ở component → BACKEND_VERIFICATION_REQUIRED | 84 | P1 / REQUIRES_VERIFICATION | `src/app/(app)/courses/[courseId]/index.tsx:1` `src/features/course/screens/AdminCourseDetailScreen.tsx:1` |
| S-COURSE-ROSTER | Danh sách thành viên khóa học | M-COURSE | Danh sách thành viên theo loại (HLV/trợ giảng/học viên) của một khóa; cho phép thêm nhân sự (COURSE_STAFF_ASSIGNMENT_CREATE). Phạm vi: nhóm  | courseId, memberKind, personId từng thành viên | Quản lý/HLV | ANNOUNCEMENT_SEND_TENANT / _ASSIGNED (BE); FE chưa có hằng số | PERSON (chọn nhiều, tối đa 50 target) | Thành viên đã chọn (học viên hoặc HLV/trợ giảng theo memberKind) | Bulk: gửi cho nhóm học viên cụ thể của khóa | Bulk Action sau khi chọn nhiều (CHƯA có chế độ chọn nhiều) | PERSON hợp lệ; maxTargets=50 (BE guide) | Chưa có multi-select; danh sách phân trang | Với staff cần SEND_TENANT | 70 | P2 / REQUIRES_VERIFICATION | `src/app/(app)/courses/[courseId]/members/[memberKind]/index.tsx:1` `src/features/course-member-roster/screens/CourseMemberRosterScreen.tsx:1` |
| S-COURSE-PLANS | Gói học của khóa | M-COURSE | Danh sách training plan theo khóa. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Khóa học, g | courseId, trainingPlanId | Quản lý | ANNOUNCEMENT_SEND_TENANT / _ASSIGNED (BE); FE chưa có hằng số | TRAINING_PLAN | Học viên theo gói | Từ danh sách gói | Menu ba chấm trên card gói | BE sẵn sàng |  |  | 53 | P3 / REQUIRES_VERIFICATION | `src/app/(app)/courses/[courseId]/packages/index.tsx:1` |
| S-COURSE-REGISTER | Đăng ký khóa học | M-COURSE | Đăng ký gói thuộc khóa. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Khóa học, gói học & đă | — | — | — | — | — | Không phù hợp: Màn đăng ký/thương mại: người nhận là chính người dùng. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/courses/[courseId]/register/index.tsx:1` `src/features/student-commerce/screens/TrainingPlanRegistrationScreen.tsx:1` |
| S-COURSE-SCHEDULES | Lịch học của khóa | M-COURSE | Danh sách CourseSchedule của một khóa, lọc theo sessionType REQUIRED/STANDARD. Phạm vi: LỊCH KHÓA (course × khung giờ). | courseId, courseScheduleId (CourseScheduleResponse.courseScheduleId) | HLV được phân công; quản lý | ANNOUNCEMENT_SEND_TENANT / _ASSIGNED (BE); FE chưa có hằng số | COURSE_SCHEDULE | Học viên/phụ huynh của lịch (CourseSchedule) đã chọn | Báo thay đổi riêng một lịch học (REQUIRED/STANDARD) | Menu ba chấm trên card lịch (CourseScheduleListScreen) hoặc bottom sheet hành động | BE sẵn sàng; trùng COURSE_SCHEDULE trong ASSIGNED |  | Chỉ lịch HLV đang phân công ACTIVE | 75 | P2 / REQUIRES_VERIFICATION | `src/app/(app)/courses/[courseId]/schedules/index.tsx:1` `src/features/course/screens/CourseScheduleListScreen.tsx:1` |
| S-COURSE-SCHEDULE-EDIT | Sửa lịch học của khóa | M-COURSE | Sửa CourseSchedule + phân công HLV. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Khóa học,  | — | — | — | — | — | Không phù hợp: Màn đăng ký/thương mại: người nhận là chính người dùng. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/courses/[courseId]/schedules/[courseScheduleId]/edit.tsx:1` `src/features/course/screens/CourseScheduleEditScreen.tsx:1` |
| S-MKT-OVERVIEW | Marketing: Tổng quan | M-MKT | Dashboard marketing. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM. | — | — | — | — | — | Không phù hợp: Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/marketing/index.tsx:1` `src/features/marketing/screens/MarketingOverviewScreen.tsx:1` |
| S-MKT-ENROLL | Marketing: Tuyển sinh | M-MKT | Tab tuyển sinh. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM. | — | — | — | — | — | Không phù hợp: Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/marketing/enrollment.tsx:1` `src/features/marketing/screens/MarketingEnrollmentScreen.tsx:1` |
| S-MKT-LEADS | Danh sách lead | M-MKT | Lead. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM. | — | — | — | — | — | Không phù hợp: Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/marketing/leads/index.tsx:1` `src/features/crm/screens/LeadsScreen.tsx:1` |
| S-MKT-LEAD-CREATE | Tạo lead | M-MKT | Tạo lead. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM. | — | — | — | — | — | Không phù hợp: Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/marketing/leads/create.tsx:1` `src/features/crm/screens/CreateLeadScreen.tsx:1` |
| S-MKT-LEAD-DETAIL | Chi tiết lead | M-MKT | Chi tiết lead; đặt lịch học thử. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & C | — | — | — | — | — | Không phù hợp: Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/marketing/leads/[id]/index.tsx:1` `src/features/crm/screens/LeadDetailScreen.tsx:1` |
| S-MKT-LEAD-EDIT | Sửa lead | M-MKT | Sửa lead. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM. | — | — | — | — | — | Không phù hợp: Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/marketing/leads/[id]/edit.tsx:1` `src/features/crm/screens/CreateLeadScreen.tsx:1` |
| S-MKT-CONTENT | Marketing: Nội dung | M-MKT | Danh sách nội dung. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM. | — | — | — | — | — | Không phù hợp: Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/marketing/content.tsx:1` `src/features/marketing/screens/MarketingContentScreen.tsx:1` |
| S-MKT-CONTENT-DETAIL | Chi tiết nội dung | M-MKT | Chi tiết + đồng bộ. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM. | — | — | — | — | — | Không phù hợp: Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/marketing/content/[id].tsx:1` `src/features/marketing/screens/ContentDetailScreen.tsx:1` |
| S-MKT-CONTENT-CREATE | Khai báo nội dung | M-MKT | Khai báo nội dung bước 1. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM. | — | — | — | — | — | Không phù hợp: Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/marketing/content/create.tsx:1` `src/features/marketing/screens/DeclareContentScreen.tsx:1` |
| S-MKT-CONTENT-CREATE2 | Khai báo chi tiết nội dung | M-MKT | Khai báo bước 2. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM. | — | — | — | — | — | Không phù hợp: Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/marketing/content/create-details.tsx:1` `src/features/marketing/screens/DeclareContentDetailsScreen.tsx:1` |
| S-MKT-CONTENT-PUB | Nội dung đã đăng | M-MKT | Danh sách đã đăng. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM. | — | — | — | — | — | Không phù hợp: Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/marketing/content/published.tsx:1` `src/features/marketing/screens/PublishedContentsScreen.tsx:1` |
| S-MKT-CONTENT-GROWTH | Lịch sử tăng trưởng nội dung | M-MKT | Biểu đồ tăng trưởng (param id). Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CR | — | — | — | — | — | Không phù hợp: Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/marketing/content/growth-history.tsx:1` `src/features/marketing/screens/ContentGrowthHistoryScreen.tsx:1` |
| S-MKT-GROUPS | Nhóm marketing | M-MKT | Danh sách nhóm. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM. | — | — | — | — | — | Không phù hợp: Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/marketing/groups.tsx:1` `src/features/marketing/screens/MarketingGroupsScreen.tsx:1` |
| S-MKT-GROUP-DETAIL | Chi tiết nhóm marketing | M-MKT | Thành viên, tài khoản MXH. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM. | — | — | — | — | — | Không phù hợp: Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/marketing/groups/[id]/index.tsx:1` `src/features/marketing/screens/MarketingGroupDetailScreen.tsx:1` |
| S-MKT-GROUP-KPI | KPI nhóm marketing | M-MKT | KPI nhóm. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM. | — | — | — | — | — | Không phù hợp: Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/marketing/groups/[id]/kpi.tsx:1` `src/features/marketing/screens/MarketingGroupKpiScreen.tsx:1` |
| S-MKT-TEAM | Đội ngũ marketing | M-MKT | Danh sách đội ngũ. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM. | — | — | — | — | — | Không phù hợp: Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/marketing/team.tsx:1` `src/features/marketing/screens/MarketingTeamScreen.tsx:1` |
| S-MKT-STAFF-DETAIL | Chi tiết nhân sự marketing | M-MKT | Đặt/sửa mục tiêu. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM. | — | — | — | — | — | Không phù hợp: Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/marketing/staff/[id].tsx:1` `src/features/marketing/screens/StaffDetailScreen.tsx:1` |
| S-MKT-STAFF-CREATE | Thêm nhân sự marketing | M-MKT | defaultGroupId, lockGroup. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM. | — | — | — | — | — | Không phù hợp: Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/marketing/staff/create.tsx:1` `src/features/marketing/screens/CreateMarketingStaffScreen.tsx:1` |
| S-MKT-SETTINGS | Thông số marketing | M-MKT | Cấu hình thông số. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM. | — | — | — | — | — | Không phù hợp: Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/marketing/settings.tsx:1` `src/features/marketing/screens/MarketingSettingsScreen.tsx:1` |
| S-MKT-SOCIAL | Tài khoản mạng xã hội | M-MKT | Danh sách tài khoản MXH. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM. | — | — | — | — | — | Không phù hợp: Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/marketing/social-accounts/index.tsx:1` `src/features/marketing/screens/MarketingSocialAccountsScreen.tsx:1` |
| S-MKT-SOCIAL-DETAIL | Chi tiết tài khoản MXH | M-MKT | Chi tiết tài khoản. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM. | — | — | — | — | — | Không phù hợp: Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/marketing/social-accounts/[id].tsx:1` `src/features/marketing/screens/SocialAccountDetailScreen.tsx:1` |
| S-MKT-SOCIAL-CREATE | Thêm tài khoản MXH | M-MKT | Thông tin tài khoản. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM. | — | — | — | — | — | Không phù hợp: Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/marketing/social-accounts/create.tsx:1` `src/features/marketing/screens/CreateSocialAccountInfoScreen.tsx:1` |
| S-MKT-SOCIAL-CONNECT | Kết nối tài khoản MXH | M-MKT | Nhập token kết nối. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM. | — | — | — | — | — | Không phù hợp: Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/marketing/social-accounts/connect.tsx:1` `src/features/marketing/screens/ConnectSocialAccountTokenScreen.tsx:1` |
| S-HOME-SUPPORT | Hỗ trợ khách hàng | M-HOME | Màn hỗ trợ. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Điều hướng chính (Home/Tính năng/K | — | — | — | — | — | Không phù hợp: Màn điều hướng chung/hỗ trợ. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/support.tsx:1` `src/features/support/screens/CustomerSupportScreen.tsx:1` |
| S-ADMIN-SENSOR | Luồng cảm biến MQTT | M-ADMIN | Màn debug cảm biến. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, t | — | — | — | — | — | Không phù hợp: Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(app)/mqtt-sensor.tsx:1` `src/features/sensor/screens/SensorStreamScreen.tsx:1` |
| S-SPAR-LOBBY | Sảnh đối kháng | M-SPAR | Sảnh phòng đối kháng. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Đối kháng & luyện tập. | — | — | — | — | — | Không phù hợp: Đối kháng/luyện tập thời gian thực: không có đối tượng thông báo; ngoài phạm vi. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(sparring)/tkd/index.tsx:1` `src/features/sparring/screens/SparringLobbyScreen.native.tsx:1` |
| S-SPAR-ROOM | Phòng đối kháng | M-SPAR | Phòng theo roomCode. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Đối kháng & luyện tập. | — | — | — | — | — | Không phù hợp: Đối kháng/luyện tập thời gian thực: không có đối tượng thông báo; ngoài phạm vi. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(sparring)/tkd/[roomCode].tsx:1` `src/features/sparring/screens/SparringRoomScreen.native.tsx:1` |
| S-SPAR-PRACTICE-LOBBY | Sảnh luyện tập (nhập mã 4 số) | M-SPAR | Nhập mã phòng luyện tập. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Đối kháng & luyện tập | — | — | — | — | — | Không phù hợp: Đối kháng/luyện tập thời gian thực: không có đối tượng thông báo; ngoài phạm vi. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(sparring)/practice/index.tsx:1` |
| S-SPAR-PRACTICE-ROOM | Phòng luyện tập | M-SPAR | Phòng luyện tập. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Đối kháng & luyện tập. | — | — | — | — | — | Không phù hợp: Đối kháng/luyện tập thời gian thực: không có đối tượng thông báo; ngoài phạm vi. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(sparring)/practice/[roomCode].tsx:1` `src/features/sparring-practice/screens/PracticeRoomScreen.native.tsx:1` |
| S-SPAR-TKD-PRACTICE-LOBBY | Sảnh luyện tập (alias /tkd) | M-SPAR | Re-export của practice/index. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Đối kháng & luyệ | — | — | — | — | — | Không phù hợp: Đối kháng/luyện tập thời gian thực: không có đối tượng thông báo; ngoài phạm vi. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(sparring)/tkd/practice/index.tsx:1` |
| S-SPAR-TKD-PRACTICE-ROOM | Phòng luyện tập (alias /tkd) | M-SPAR | Cùng PracticeRoomScreen. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Đối kháng & luyện tập | — | — | — | — | — | Không phù hợp: Đối kháng/luyện tập thời gian thực: không có đối tượng thông báo; ngoài phạm vi. | — | — | — | — | 26 | NOT_RECOMMENDED | `src/app/(sparring)/tkd/practice/[roomCode].tsx:1` `src/features/sparring-practice/screens/PracticeRoomScreen.native.tsx:1` |

## Phân tích chi tiết cho màn ưu tiên

### S-SCHED-TIMETABLE — Thời khóa biểu (P1 98/100 · REQUIRES_VERIFICATION)

- Nhu cầu: HLV báo học viên mang giày thể thao/dụng cụ; báo đổi giờ/địa điểm
- Người tạo: HLV được phân công; quản lý (SEND_TENANT)
- Người nhận: Học viên (và phụ huynh) của buổi đã chọn
- Context ID dùng được: classSessionId, courseId (ClassSessionCalendarResponse, class-session.dto.ts:57-71)
- Xác định người nhận từ dữ liệu FE hiện có?: Không — FE không có danh sách người nhận; **backend resolve** theo target (AnnouncementTargetResolver). FE chỉ hiển thị số từ /preview.
- Cần API/permission mới?: BE: CLASS_SESSION là target hợp lệ cho ASSIGNED (AnnouncementAccessPolicy.java:30-31,112). Data gap: Sheet không có courseScheduleId/danh sách học viên; BE tự resolve
- Rủi ro gửi nhầm/trùng: Gửi nhầm buổi cùng khóa khác giờ; buổi bị hủy/đã qua
- Vị trí UI: Bottom Sheet SessionDetailSheet: nút Bullhorn "Gửi thông báo" ĐÃ CÓ (SessionDetailSheet.tsx:123-136) nhưng onNotify là stub rỗng (SessionScheduleScreen.tsx:285-287) và chưa gate quyền
- Tích hợp trực tiếp hay link: trực tiếp mở Shared Composer (Bottom Sheet) với context khóa; không dẫn sang /admin/announcements
- Người nhận điều hướng được: Người nhận mở /class-sessions/{id}: registry CLASS_SESSION đã hỗ trợ cho referenceType CLASS_SESSION (registry:35-39) nhưng ANNOUNCEMENT thì không
- Không nên cho tạo khi: Buổi đã kết thúc/hủy (status) — BE phải quyết, FE chỉ cảnh báo
- Điểm: need 5 · scope 5 · context 5 · effort 5 · data 4

### S-SESSION-DETAIL — Chi tiết buổi tập (P1 95/100 · REQUIRES_VERIFICATION)

- Nhu cầu: HLV báo mang giày thể thao; báo thay đổi nội dung buổi
- Người tạo: HLV được phân công (primaryCoach) hoặc quản lý
- Người nhận: Học viên + phụ huynh của buổi (BE resolve)
- Context ID dùng được: classSessionId (route param), courseId (SessionResponse.course.courseId), primaryCoach.personId
- Xác định người nhận từ dữ liệu FE hiện có?: Không — FE không có danh sách người nhận; **backend resolve** theo target (AnnouncementTargetResolver). FE chỉ hiển thị số từ /preview.
- Cần API/permission mới?: BE sẵn sàng với CLASS_SESSION. Data gap: SessionResponse không có courseScheduleId, danh sách học viên, trạng thái học viên; FE không đếm được người nhận
- Rủi ro gửi nhầm/trùng: Buổi hủy/hoãn: nên chặn hoặc cảnh báo
- Vị trí UI: Nút trong FloatingActionBar của chi tiết buổi (icon Bullhorn, kiểu nút icon 44px như nút xóa ClassSessionDetailScreen.tsx:115-127)
- Tích hợp trực tiếp hay link: trực tiếp mở Shared Composer (Bottom Sheet) với context khóa; không dẫn sang /admin/announcements
- Người nhận điều hướng được: Có: /class-sessions/{id}
- Không nên cho tạo khi: Khi capabilities không cho CLASS_SESSION; buổi đã xóa
- Điểm: need 5 · scope 5 · context 5 · effort 4 · data 4

### S-BRANCH-DETAIL — Chi tiết cơ sở (P1 90/100 · REQUIRES_VERIFICATION)

- Nhu cầu: Quản lý báo tạm đóng phòng tập (status MAINTENANCE/CLOSED)
- Người tạo: Quản lý (SEND_TENANT)
- Người nhận: Học viên/phụ huynh của các lớp tại cơ sở (BE resolve — cần xác minh), STAFF nếu cần
- Context ID dùng được: branchId (route param, Number)
- Xác định người nhận từ dữ liệu FE hiện có?: Không — FE không có danh sách người nhận; **backend resolve** theo target (AnnouncementTargetResolver). FE chỉ hiển thị số từ /preview.
- Cần API/permission mới?: BE: BRANCH hợp lệ, id kiểu số (BE guide §4.1). Data gap: FE dùng branchId:number (BranchResponse), khớp BE; chưa có số học viên theo cơ sở
- Rủi ro gửi nhầm/trùng: Gửi cả tenant thay vì một cơ sở
- Vị trí UI: Nút icon trong FloatingActionBar cạnh Chỉnh sửa/Xóa (BranchDetailScreen.tsx:130-150); gợi ý nhắc gửi thông báo ngay sau khi đổi trạng thái sang MAINTENANCE/CLOSED trong sheet sửa
- Tích hợp trực tiếp hay link: trực tiếp mở Shared Composer (Bottom Sheet) với context khóa; không dẫn sang /admin/announcements
- Người nhận điều hướng được: Registry chưa có referenceType BRANCH
- Không nên cho tạo khi: —
- Điểm: need 5 · scope 4 · context 5 · effort 4 · data 4

### S-NOTIF-INBOX — Hộp thư thông báo (P1 89/100 · REQUIRES_VERIFICATION)

- Nhu cầu: Admin tạo thông báo toàn trung tâm; điểm vào chung cho mọi loại target
- Người tạo: Người có capabilities.canSend (ANNOUNCEMENT_SEND_TENANT/ASSIGNED)
- Người nhận: Toàn trung tâm hoặc nhóm do người gửi chọn (STUDENT/GUARDIAN/STAFF)
- Context ID dùng được: tenantId (auth store, KHÔNG gửi lên; BE suy ra)
- Xác định người nhận từ dữ liệu FE hiện có?: Không — FE không có danh sách người nhận; **backend resolve** theo target (AnnouncementTargetResolver). FE chỉ hiển thị số từ /preview.
- Cần API/permission mới?: BE sẵn sàng (capabilities/targets/preview/send); FE chưa có client. Data gap: Chưa có client capabilities/targets; chưa có màn lịch sử/retry
- Rủi ro gửi nhầm/trùng: Gửi nhầm toàn tenant; gửi trùng (đã có clientRequestId idempotency)
- Vị trí UI: Header Action (HeaderActionButton cạnh nút Lọc, NotificationScreen.tsx:167) chỉ hiện khi capabilities.canSend
- Tích hợp trực tiếp hay link: trực tiếp mở Shared Composer (Bottom Sheet) với context khóa; không dẫn sang /admin/announcements
- Người nhận điều hướng được: Người nhận mở chi tiết, nhưng resolveNotificationHref trả null cho ANNOUNCEMENT (notificationNavigationRegistry.ts:518-520) → không có deep link
- Không nên cho tạo khi: Khi capabilities.canSend=false hoặc target type không được phép
- Điểm: need 5 · scope 4 · context 5 · effort 3 · data 5

### S-NOTIF-ANNOUNCE — Gửi thông báo thủ công (hiện có) (P1 87/100 · REQUIRES_VERIFICATION)

- Nhu cầu: Màn gửi thủ công hiện có — nền tảng để nâng cấp thành Composer
- Người tạo: SYSTEM_ADMIN (gate ở menu)
- Người nhận: Role code nhập tay hoặc toàn trung tâm khi để trống
- Context ID dùng được: —
- Xác định người nhận từ dữ liệu FE hiện có?: Không — FE không có danh sách người nhận; **backend resolve** theo target (AnnouncementTargetResolver). FE chỉ hiển thị số từ /preview.
- Cần API/permission mới?: FE gọi /notifications/announcements/{preview,send} với body {title, body, urgent, clientRequestId, roleCodes} — dùng trường roleCodes mà BE guide ghi deprecated; chưa dùng targets/audiences. Data gap: Không có picker target; roleCsv là ô nhập tay (ManualAnnouncementScreen.tsx:96-101); clientRequestId dạng "ann-<time>-<rand>" (dòng 27-29) KHÔNG phải UUID trong khi BE bắt buộc UUID
- Rủi ro gửi nhầm/trùng: Body deprecated + clientRequestId sai định dạng có thể bị BE từ chối (UNVERIFIED chạy thực tế)
- Vị trí UI: Đã có: menu "Gửi thông báo thủ công" trong AccountScreen drawer (AccountScreen.tsx:130)
- Tích hợp trực tiếp hay link: trực tiếp mở Shared Composer (Bottom Sheet) với context khóa; không dẫn sang /admin/announcements
- Người nhận điều hướng được: Không có deep link cho ANNOUNCEMENT
- Không nên cho tạo khi: —
- Điểm: need 5 · scope 4 · context 5 · effort 3 · data 4

### S-COURSE-DETAIL — Chi tiết khóa học (quản trị) (P1 84/100 · REQUIRES_VERIFICATION)

- Nhu cầu: Quản lý báo kế hoạch kiểm tra cuối khóa; báo lịch/nội quy khóa
- Người tạo: Quản lý; HLV chính (chỉ qua COURSE_SCHEDULE được phân công)
- Người nhận: Học viên/phụ huynh đang học khóa; HLV/trợ giảng khi audience STAFF (chỉ SEND_TENANT)
- Context ID dùng được: courseId (route param, có fallback "basic"), courseSchedules[].courseScheduleId
- Xác định người nhận từ dữ liệu FE hiện có?: Không — FE không có danh sách người nhận; **backend resolve** theo target (AnnouncementTargetResolver). FE chỉ hiển thị số từ /preview.
- Cần API/permission mới?: BE: COURSE hợp lệ cho SEND_TENANT; ASSIGNED chỉ COURSE_SCHEDULE/CLASS_SESSION/PERSON (AnnouncementAccessPolicy.java:30-31). Data gap: Khái niệm "kiểm tra cuối khóa" không có entity (BeltExam là entity gần nhất, không gắn Course)
- Rủi ro gửi nhầm/trùng: Nhầm Course với CourseSchedule: gửi cả khóa thay vì một lịch
- Vị trí UI: Nút icon trong FloatingActionBar (cùng hàng Sửa / Gói học / Xóa, AdminCourseDetailScreen.tsx:206-222)
- Tích hợp trực tiếp hay link: trực tiếp mở Shared Composer (Bottom Sheet) với context khóa; không dẫn sang /admin/announcements
- Người nhận điều hướng được: Có: /courses/{courseId} (registry case COURSE)
- Không nên cho tạo khi: Khóa INACTIVE/đã kết thúc
- Điểm: need 4 · scope 4 · context 5 · effort 4 · data 4

### S-PERSON-DETAIL — Chi tiết học viên/HLV (P2 76/100 · REQUIRES_VERIFICATION)

- Nhu cầu: Nhắn riêng học viên: nhắc đóng phí, báo kết quả
- Người tạo: Quản lý; HLV nếu học viên thuộc lịch được phân công
- Người nhận: Học viên (và phụ huynh) hoặc HLV (khi personType=coach, audience STAFF → cần SEND_TENANT)
- Context ID dùng được: studentCode (route; thực tế dùng làm personId — xem ghi chú), personType
- Xác định người nhận từ dữ liệu FE hiện có?: Không — FE không có danh sách người nhận; **backend resolve** theo target (AnnouncementTargetResolver). FE chỉ hiển thị số từ /preview.
- Cần API/permission mới?: PERSON hợp lệ. Data gap: Route param tên studentCode nhưng được dùng như personId ở /students/${studentCode}/users (route users/index.tsx:25-31) → cần xác minh studentCode có phải UUID personId
- Rủi ro gửi nhầm/trùng: Gửi nhầm person khác (mã vs UUID)
- Vị trí UI: Menu ba chấm hoặc nút icon trong FloatingActionBar (PersonDetailScreen.tsx:255-300)
- Tích hợp trực tiếp hay link: trực tiếp mở Shared Composer (Bottom Sheet) với context khóa; không dẫn sang /admin/announcements
- Người nhận điều hướng được: —
- Không nên cho tạo khi: Học viên không có tài khoản (BE trả missingAccountStudentCount)
- Điểm: need 3 · scope 5 · context 4 · effort 3 · data 4

### S-BRANCH-SCHEDULES — Khung giờ học của cơ sở (P2 75/100 · REQUIRES_VERIFICATION)

- Nhu cầu: Báo đổi/hủy khung giờ định kỳ
- Người tạo: Quản lý
- Người nhận: Học viên thuộc khung giờ (BE resolve)
- Context ID dùng được: branchId, scheduleId (ClassScheduleResponse.scheduleId)
- Xác định người nhận từ dữ liệu FE hiện có?: Không — FE không có danh sách người nhận; **backend resolve** theo target (AnnouncementTargetResolver). FE chỉ hiển thị số từ /preview.
- Cần API/permission mới?: CLASS_SCHEDULE có trong resolver (AnnouncementTargetResolver.java:171)
- Rủi ro gửi nhầm/trùng: Nhầm ClassSchedule (khung giờ) với CourseSchedule (lịch khóa)
- Vị trí UI: Menu ba chấm/Context menu trên card khung giờ
- Tích hợp trực tiếp hay link: trực tiếp mở Shared Composer (Bottom Sheet) với context khóa; không dẫn sang /admin/announcements
- Người nhận điều hướng được: 
- Không nên cho tạo khi: —
- Điểm: need 3 · scope 4 · context 5 · effort 3 · data 4

### S-COURSE-SCHEDULES — Lịch học của khóa (P2 75/100 · REQUIRES_VERIFICATION)

- Nhu cầu: Báo thay đổi riêng một lịch học (REQUIRED/STANDARD)
- Người tạo: HLV được phân công; quản lý
- Người nhận: Học viên/phụ huynh của lịch (CourseSchedule) đã chọn
- Context ID dùng được: courseId, courseScheduleId (CourseScheduleResponse.courseScheduleId)
- Xác định người nhận từ dữ liệu FE hiện có?: Không — FE không có danh sách người nhận; **backend resolve** theo target (AnnouncementTargetResolver). FE chỉ hiển thị số từ /preview.
- Cần API/permission mới?: BE sẵn sàng; trùng COURSE_SCHEDULE trong ASSIGNED
- Rủi ro gửi nhầm/trùng: Gửi nhầm lịch cùng khóa
- Vị trí UI: Menu ba chấm trên card lịch (CourseScheduleListScreen) hoặc bottom sheet hành động
- Tích hợp trực tiếp hay link: trực tiếp mở Shared Composer (Bottom Sheet) với context khóa; không dẫn sang /admin/announcements
- Người nhận điều hướng được: /courses/{courseId}/schedules
- Không nên cho tạo khi: Lịch INACTIVE
- Điểm: need 3 · scope 4 · context 5 · effort 3 · data 4

### S-STUDENT-LIST — Danh sách học viên (P2 72/100 · REQUIRES_VERIFICATION)

- Nhu cầu: Người có quyền gửi cho nhóm học viên cụ thể
- Người tạo: Quản lý
- Người nhận: Nhóm học viên đã chọn
- Context ID dùng được: personId từng học viên (item)
- Xác định người nhận từ dữ liệu FE hiện có?: Không — FE không có danh sách người nhận; **backend resolve** theo target (AnnouncementTargetResolver). FE chỉ hiển thị số từ /preview.
- Cần API/permission mới?: maxTargets=50. Data gap: Chọn nhiều + chọn theo bộ lọc chưa có; BE không có target "theo bộ lọc"
- Rủi ro gửi nhầm/trùng: Chọn theo bộ lọc rồi phân trang → thiếu người
- Vị trí UI: Bulk action sau chọn nhiều (chưa có multi-select; có bộ lọc trạng thái/giới/đai ở sheet)
- Tích hợp trực tiếp hay link: trực tiếp mở Shared Composer (Bottom Sheet) với context khóa; không dẫn sang /admin/announcements
- Người nhận điều hướng được: 
- Không nên cho tạo khi: >50 người
- Điểm: need 4 · scope 4 · context 3 · effort 4 · data 2

### S-PLAN-DETAIL — Chi tiết gói học (P2 70/100 · REQUIRES_VERIFICATION)

- Nhu cầu: Báo thay đổi giá/quyền lợi của gói
- Người tạo: Quản lý
- Người nhận: Học viên đang theo gói (BE resolve, cần xác minh định nghĩa "đang theo")
- Context ID dùng được: trainingPlanId (route param), course.courseId
- Xác định người nhận từ dữ liệu FE hiện có?: Không — FE không có danh sách người nhận; **backend resolve** theo target (AnnouncementTargetResolver). FE chỉ hiển thị số từ /preview.
- Cần API/permission mới?: TRAINING_PLAN có trong resolver (AnnouncementTargetResolver.java:171)
- Rủi ro gửi nhầm/trùng: Hiểu nhầm Gói (Package/TrainingPlan) với Khóa
- Vị trí UI: Nút icon trong FloatingActionBar
- Tích hợp trực tiếp hay link: trực tiếp mở Shared Composer (Bottom Sheet) với context khóa; không dẫn sang /admin/announcements
- Người nhận điều hướng được: —
- Không nên cho tạo khi: —
- Điểm: need 3 · scope 3 · context 5 · effort 3 · data 4

### S-COURSE-ROSTER — Danh sách thành viên khóa học (P2 70/100 · REQUIRES_VERIFICATION)

- Nhu cầu: Bulk: gửi cho nhóm học viên cụ thể của khóa
- Người tạo: Quản lý/HLV
- Người nhận: Thành viên đã chọn (học viên hoặc HLV/trợ giảng theo memberKind)
- Context ID dùng được: courseId, memberKind, personId từng thành viên
- Xác định người nhận từ dữ liệu FE hiện có?: Không — FE không có danh sách người nhận; **backend resolve** theo target (AnnouncementTargetResolver). FE chỉ hiển thị số từ /preview.
- Cần API/permission mới?: PERSON hợp lệ; maxTargets=50 (BE guide). Data gap: Chưa có multi-select; danh sách phân trang
- Rủi ro gửi nhầm/trùng: Chọn nhầm khi danh sách phân trang
- Vị trí UI: Bulk Action sau khi chọn nhiều (CHƯA có chế độ chọn nhiều)
- Tích hợp trực tiếp hay link: trực tiếp mở Shared Composer (Bottom Sheet) với context khóa; không dẫn sang /admin/announcements
- Người nhận điều hướng được: —
- Không nên cho tạo khi: Vượt 50 người → dùng target COURSE
- Điểm: need 3 · scope 4 · context 4 · effort 4 · data 2

### S-HOME-ACTIVITIES — Tính năng (lưới chức năng) (P2 69/100 · REQUIRES_VERIFICATION)

- Nhu cầu: Thẻ "Gửi thông báo" trong nhóm Vận hành cho người có quyền
- Người tạo: Người có capabilities.canSend
- Người nhận: Tùy picker
- Context ID dùng được: —
- Xác định người nhận từ dữ liệu FE hiện có?: Không — FE không có danh sách người nhận; **backend resolve** theo target (AnnouncementTargetResolver). FE chỉ hiển thị số từ /preview.
- Cần API/permission mới?: BE sẵn sàng. Data gap: ACTIVITIES_GROUPS dùng requiredPermissions kiểu Permission; permission ANNOUNCEMENT_* chưa có trong permissions.ts
- Rủi ro gửi nhầm/trùng: Trùng với entry khác
- Vị trí UI: Thẻ trong lưới ACTIVITIES_GROUPS (activities.constants.tsx) có requiredPermissions
- Tích hợp trực tiếp hay link: trực tiếp mở Shared Composer (Bottom Sheet) với context khóa; không dẫn sang /admin/announcements
- Người nhận điều hướng được: —
- Không nên cho tạo khi: —
- Điểm: need 3 · scope 4 · context 3 · effort 3 · data 5

### S-ADMIN-ROLE-DETAIL — Chi tiết vai trò (P3 59/100 · REQUIRES_VERIFICATION)

- Nhu cầu: Nhóm theo vai trò
- Người tạo: SEND_TENANT
- Người nhận: Mọi user có vai trò
- Context ID dùng được: roleCode (route param)
- Xác định người nhận từ dữ liệu FE hiện có?: Không — FE không có danh sách người nhận; **backend resolve** theo target (AnnouncementTargetResolver). FE chỉ hiển thị số từ /preview.
- Cần API/permission mới?: ROLE dùng role code (BE guide §4.1)
- Rủi ro gửi nhầm/trùng: Gửi cho vai trò quản trị nhầm
- Vị trí UI: Menu ba chấm ở chi tiết vai trò
- Tích hợp trực tiếp hay link: trực tiếp mở Shared Composer (Bottom Sheet) với context khóa; không dẫn sang /admin/announcements
- Người nhận điều hướng được: 
- Không nên cho tạo khi: Ưu tiên picker trong Composer
- Điểm: need 2 · scope 4 · context 3 · effort 3 · data 3

### S-COACH-LIST — Danh sách huấn luyện viên (P3 58/100 · REQUIRES_VERIFICATION)

- Nhu cầu: Thông báo họp/đổi lịch cho HLV
- Người tạo: Quản lý (SEND_TENANT)
- Người nhận: Nhóm HLV đã chọn
- Context ID dùng được: personId từng HLV
- Xác định người nhận từ dữ liệu FE hiện có?: Không — FE không có danh sách người nhận; **backend resolve** theo target (AnnouncementTargetResolver). FE chỉ hiển thị số từ /preview.
- Cần API/permission mới?: STAFF audience chỉ SEND_TENANT. Data gap: Không có multi-select
- Rủi ro gửi nhầm/trùng: —
- Vị trí UI: Bulk action
- Tích hợp trực tiếp hay link: trực tiếp mở Shared Composer (Bottom Sheet) với context khóa; không dẫn sang /admin/announcements
- Người nhận điều hướng được: 
- Không nên cho tạo khi: —
- Điểm: need 3 · scope 3 · context 3 · effort 3 · data 2

### S-SESSION-ATTEND — Điểm danh & đánh giá buổi tập (P3 56/100 · REQUIRES_VERIFICATION)

- Nhu cầu: Nhắc học viên vắng/đến muộn (bulk sau khi chọn)
- Người tạo: HLV
- Người nhận: Học viên đã chọn trong danh sách điểm danh
- Context ID dùng được: classSessionId, personId từng học viên
- Xác định người nhận từ dữ liệu FE hiện có?: Không — FE không có danh sách người nhận; **backend resolve** theo target (AnnouncementTargetResolver). FE chỉ hiển thị số từ /preview.
- Cần API/permission mới?: PERSON là target hợp lệ cho ASSIGNED nếu học viên thuộc lịch phân công (AnnouncementAccessPolicy.java:115). Data gap: Không có multi-select
- Rủi ro gửi nhầm/trùng: Gửi trùng với thông báo hệ thống
- Vị trí UI: Bulk action sau chọn nhiều học viên (CHƯA có chế độ chọn nhiều ở màn này)
- Tích hợp trực tiếp hay link: trực tiếp mở Shared Composer (Bottom Sheet) với context khóa; không dẫn sang /admin/announcements
- Người nhận điều hướng được: —
- Không nên cho tạo khi: Khi thông báo hệ thống đã phủ
- Điểm: need 2 · scope 3 · context 4 · effort 3 · data 2

### S-ENROLL-STUDENT-COURSES — Ghi danh của học viên (P3 55/100 · REQUIRES_VERIFICATION)

- Nhu cầu: Nhắc gia hạn gói thủ công
- Người tạo: Quản lý
- Người nhận: Học viên
- Context ID dùng được: personId, enrollmentId
- Xác định người nhận từ dữ liệu FE hiện có?: Không — FE không có danh sách người nhận; **backend resolve** theo target (AnnouncementTargetResolver). FE chỉ hiển thị số từ /preview.
- Cần API/permission mới?: PERSON hợp lệ
- Rủi ro gửi nhầm/trùng: Gửi trùng với thông báo hệ thống
- Vị trí UI: Menu ba chấm
- Tích hợp trực tiếp hay link: trực tiếp mở Shared Composer (Bottom Sheet) với context khóa; không dẫn sang /admin/announcements
- Người nhận điều hướng được: 
- Không nên cho tạo khi: —
- Điểm: need 2 · scope 3 · context 4 · effort 2 · data 3

### S-ENROLL-STUDENT-DETAIL — Chi tiết ghi danh của học viên (P3 55/100 · REQUIRES_VERIFICATION)

- Nhu cầu: Nhắc trong chi tiết ghi danh
- Người tạo: Quản lý
- Người nhận: Học viên
- Context ID dùng được: personId, enrollmentId
- Xác định người nhận từ dữ liệu FE hiện có?: Không — FE không có danh sách người nhận; **backend resolve** theo target (AnnouncementTargetResolver). FE chỉ hiển thị số từ /preview.
- Cần API/permission mới?: PERSON hợp lệ. Data gap: Route fallback studentCode "VQ_00123"/enrollmentId "basic-current" (không dùng làm target)
- Rủi ro gửi nhầm/trùng: —
- Vị trí UI: Menu ba chấm
- Tích hợp trực tiếp hay link: trực tiếp mở Shared Composer (Bottom Sheet) với context khóa; không dẫn sang /admin/announcements
- Người nhận điều hướng được: 
- Không nên cho tạo khi: —
- Điểm: need 2 · scope 3 · context 4 · effort 2 · data 3

### S-ADMIN-POSITION-STAFF — Nhân sự theo chức vụ (P3 54/100 · REQUIRES_VERIFICATION)

- Nhu cầu: Nhóm theo chức vụ (BE không có target POSITION)
- Người tạo: SEND_TENANT
- Người nhận: Nhân sự theo chức vụ
- Context ID dùng được: positionId, personId
- Xác định người nhận từ dữ liệu FE hiện có?: Không — FE không có danh sách người nhận; **backend resolve** theo target (AnnouncementTargetResolver). FE chỉ hiển thị số từ /preview.
- Cần API/permission mới?: KHÔNG có target type POSITION. Data gap: Phải chọn PERSON thủ công
- Rủi ro gửi nhầm/trùng: —
- Vị trí UI: Bulk action
- Tích hợp trực tiếp hay link: trực tiếp mở Shared Composer (Bottom Sheet) với context khóa; không dẫn sang /admin/announcements
- Người nhận điều hướng được: 
- Không nên cho tạo khi: —
- Điểm: need 2 · scope 3 · context 3 · effort 3 · data 3

### S-COURSE-PLANS — Gói học của khóa (P3 53/100 · REQUIRES_VERIFICATION)

- Nhu cầu: Từ danh sách gói
- Người tạo: Quản lý
- Người nhận: Học viên theo gói
- Context ID dùng được: courseId, trainingPlanId
- Xác định người nhận từ dữ liệu FE hiện có?: Không — FE không có danh sách người nhận; **backend resolve** theo target (AnnouncementTargetResolver). FE chỉ hiển thị số từ /preview.
- Cần API/permission mới?: BE sẵn sàng
- Rủi ro gửi nhầm/trùng: —
- Vị trí UI: Menu ba chấm trên card gói
- Tích hợp trực tiếp hay link: trực tiếp mở Shared Composer (Bottom Sheet) với context khóa; không dẫn sang /admin/announcements
- Người nhận điều hướng được: 
- Không nên cho tạo khi: —
- Điểm: need 2 · scope 3 · context 3 · effort 2 · data 4

### S-BRANCH-LIST — Danh sách cơ sở (P3 52/100 · REQUIRES_VERIFICATION)

- Nhu cầu: Gửi chung nhiều cơ sở
- Người tạo: Quản lý
- Người nhận: Các cơ sở đã chọn
- Context ID dùng được: branchId từng item
- Xác định người nhận từ dữ liệu FE hiện có?: Không — FE không có danh sách người nhận; **backend resolve** theo target (AnnouncementTargetResolver). FE chỉ hiển thị số từ /preview.
- Cần API/permission mới?: BE sẵn sàng. Data gap: Không có multi-select
- Rủi ro gửi nhầm/trùng: —
- Vị trí UI: Bulk action (chưa có multi-select)
- Tích hợp trực tiếp hay link: trực tiếp mở Shared Composer (Bottom Sheet) với context khóa; không dẫn sang /admin/announcements
- Người nhận điều hướng được: 
- Không nên cho tạo khi: Dùng entry ở chi tiết cơ sở
- Điểm: need 2 · scope 3 · context 2 · effort 3 · data 4

### S-ACCOUNT-DRAWER — Tài khoản (ngăn kéo bên) (P3 51/100 · REQUIRES_VERIFICATION)

- Nhu cầu: Entry phụ đã có; nên đổi gate từ role sang capabilities
- Người tạo: SYSTEM_ADMIN (hiện tại)
- Người nhận: Toàn trung tâm
- Context ID dùng được: —
- Xác định người nhận từ dữ liệu FE hiện có?: Không — FE không có danh sách người nhận; **backend resolve** theo target (AnnouncementTargetResolver). FE chỉ hiển thị số từ /preview.
- Cần API/permission mới?: BE sẵn sàng
- Rủi ro gửi nhầm/trùng: —
- Vị trí UI: Mục menu hiện có (AccountScreen.tsx:130)
- Tích hợp trực tiếp hay link: trực tiếp mở Shared Composer (Bottom Sheet) với context khóa; không dẫn sang /admin/announcements
- Người nhận điều hướng được: —
- Không nên cho tạo khi: —
- Điểm: need 2 · scope 3 · context 2 · effort 2 · data 5

### S-HOME-DASH — Trang chủ (P3 50/100)

- Nhu cầu: Quick action phụ
- Người tạo: Quản lý
- Người nhận: Toàn trung tâm
- Context ID dùng được: —
- Xác định người nhận từ dữ liệu FE hiện có?: Không — FE không có danh sách người nhận; **backend resolve** theo target (AnnouncementTargetResolver). FE chỉ hiển thị số từ /preview.
- Cần API/permission mới?: 
- Rủi ro gửi nhầm/trùng: —
- Vị trí UI: Link tới Composer (không nhúng)
- Tích hợp trực tiếp hay link: trực tiếp mở Shared Composer (Bottom Sheet) với context khóa; không dẫn sang /admin/announcements
- Người nhận điều hướng được: 
- Không nên cho tạo khi: Trùng với tab Thông báo
- Điểm: need 2 · scope 3 · context 2 · effort 3 · data 3

### S-ADMIN-BELTEXAM — Công bố kết quả thi đai (P3 48/100 · BLOCKED)

- Nhu cầu: Báo lịch kiểm tra/thi đai
- Người tạo: Quản lý
- Người nhận: Thí sinh
- Context ID dùng được: beltExamId (nội bộ màn)
- Xác định người nhận từ dữ liệu FE hiện có?: Không — FE không có danh sách người nhận; **backend resolve** theo target (AnnouncementTargetResolver). FE chỉ hiển thị số từ /preview.
- Cần API/permission mới?: BE không có AnnouncementTargetType cho BELT_EXAM; công bố kết quả đã phát BELT_EXAM_RESULT_PUBLISHED. Data gap: Thiếu target type
- Rủi ro gửi nhầm/trùng: —
- Vị trí UI: —
- Tích hợp trực tiếp hay link: trực tiếp mở Shared Composer (Bottom Sheet) với context khóa; không dẫn sang /admin/announcements
- Người nhận điều hướng được: —
- Không nên cho tạo khi: Đến khi BE có target phù hợp
- Điểm: need 3 · scope 2 · context 3 · effort 2 · data 1

### S-USER-DETAIL — Chi tiết người dùng (P3 46/100 · REQUIRES_VERIFICATION)

- Nhu cầu: Nhắn riêng tài khoản (nhân sự)
- Người tạo: SEND_TENANT
- Người nhận: Một tài khoản
- Context ID dùng được: userId
- Xác định người nhận từ dữ liệu FE hiện có?: Không — FE không có danh sách người nhận; **backend resolve** theo target (AnnouncementTargetResolver). FE chỉ hiển thị số từ /preview.
- Cần API/permission mới?: USER hợp lệ (audience DIRECT nội bộ)
- Rủi ro gửi nhầm/trùng: —
- Vị trí UI: Menu ba chấm
- Tích hợp trực tiếp hay link: trực tiếp mở Shared Composer (Bottom Sheet) với context khóa; không dẫn sang /admin/announcements
- Người nhận điều hướng được: 
- Không nên cho tạo khi: —
- Điểm: need 2 · scope 2 · context 3 · effort 2 · data 3

### S-COURSE-LIST — Danh sách khóa học (P3 44/100 · REQUIRES_VERIFICATION)

- Nhu cầu: Gửi chung cho nhiều khóa
- Người tạo: Quản lý
- Người nhận: Học viên các khóa đã chọn
- Context ID dùng được: courseId (từng item)
- Xác định người nhận từ dữ liệu FE hiện có?: Không — FE không có danh sách người nhận; **backend resolve** theo target (AnnouncementTargetResolver). FE chỉ hiển thị số từ /preview.
- Cần API/permission mới?: BE sẵn sàng. Data gap: Không có multi-select
- Rủi ro gửi nhầm/trùng: Học viên học nhiều khóa nhận trùng (BE khử trùng theo tài khoản)
- Vị trí UI: Bulk action (chưa có multi-select)
- Tích hợp trực tiếp hay link: trực tiếp mở Shared Composer (Bottom Sheet) với context khóa; không dẫn sang /admin/announcements
- Người nhận điều hướng được: 
- Không nên cho tạo khi: Ưu tiên gửi từ chi tiết khóa
- Điểm: need 2 · scope 2 · context 2 · effort 2 · data 4

## Màn không phù hợp (kèm lý do)

- S-ROOT-ENTRY Cổng khởi động (redirect theo trạng thái xác thực) — Màn khởi động.
- S-AUTH-LOGIN Đăng nhập — Màn xác thực/khởi động: không có đối tượng nghiệp vụ để làm phạm vi người nhận.
- S-AUTH-FORGOT Quên mật khẩu — Màn xác thực/khởi động: không có đối tượng nghiệp vụ để làm phạm vi người nhận.
- S-AUTH-CONTEXT Chọn ngữ cảnh người dùng — Màn xác thực/khởi động: không có đối tượng nghiệp vụ để làm phạm vi người nhận.
- S-SCHED-CHECKIN Quét mã / điểm danh khuôn mặt — Màn check-in: ngữ cảnh thao tác tức thời.
- S-HOME-EXPLORE Khám phá — Màn điều hướng chung/hỗ trợ.
- S-ACCOUNT-INFO Thông tin cá nhân — Màn thiết lập tài khoản cá nhân: người nhận sẽ chính là người dùng; thông báo bảo mật do hệ thống phát (SECURITY).
- S-ACCOUNT-PWD Đổi mật khẩu — Màn thiết lập tài khoản cá nhân: người nhận sẽ chính là người dùng; thông báo bảo mật do hệ thống phát (SECURITY).
- S-ACCOUNT-RECOVERY Email khôi phục — Màn thiết lập tài khoản cá nhân: người nhận sẽ chính là người dùng; thông báo bảo mật do hệ thống phát (SECURITY).
- S-NOTIF-PREFS Cài đặt thông báo cá nhân — Màn cấu hình/chi tiết thông báo, không phải điểm tạo nội dung.
- S-NOTIF-POLICY Cấu hình chính sách thông báo (tenant) — Màn cấu hình/chi tiết thông báo, không phải điểm tạo nội dung.
- S-NOTIF-DETAIL Chi tiết thông báo — Màn cấu hình/chi tiết thông báo, không phải điểm tạo nội dung.
- S-ACCOUNT-DEVFEAT Tính năng phát triển (feature flags) — Màn thiết lập tài khoản cá nhân: người nhận sẽ chính là người dùng; thông báo bảo mật do hệ thống phát (SECURITY).
- S-ACCOUNT-DEVFEAT-ID Tính năng phát triển (theo id) — Màn thiết lập tài khoản cá nhân: người nhận sẽ chính là người dùng; thông báo bảo mật do hệ thống phát (SECURITY).
- S-ENROLL-MYCOURSES Khóa học của tôi (ghi danh) — Đối tượng cá nhân hóa; sự kiện hệ thống đã phủ.
- S-ENROLL-MYCOURSE-DETAIL Chi tiết ghi danh của tôi — Đối tượng cá nhân hóa; sự kiện hệ thống đã phủ.
- S-COURSE-REGISTER-ME Đăng ký gói học (tài khoản) — Màn đăng ký/thương mại: người nhận là chính người dùng.
- S-LEAVE-NEW Tạo đơn xin nghỉ — Đơn nghỉ đã có sự kiện hệ thống LEAVE_REQUEST_*; thông báo thủ công không phù hợp ngữ cảnh duyệt.
- S-LEAVE-DETAIL Chi tiết đơn xin nghỉ — Đơn nghỉ đã có sự kiện hệ thống LEAVE_REQUEST_*; thông báo thủ công không phù hợp ngữ cảnh duyệt.
- S-WALLET-TOPUP-ME Nạp ví (yêu cầu) — Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng.
- S-WALLET-ME Ví của tôi — Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng.
- S-WALLET-PENDING-ME Yêu cầu nạp chờ duyệt (của tôi) — Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng.
- S-WALLET-GUIDE Hướng dẫn nạp tiền — Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng.
- S-WALLET-TXN-ME Giao dịch ví của tôi — Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng.
- S-WALLET-REVIEW-LIST Duyệt yêu cầu nạp tiền — Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng.
- S-WALLET-REVIEW-DETAIL Chi tiết yêu cầu nạp tiền — Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng.
- S-ADMIN-DEVICES Thiết bị & cảnh báo — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.
- S-ADMIN-DEVICE-EDIT Sửa thiết bị — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.
- S-ADMIN-KNOW Kho tri thức (catalog) — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.
- S-ADMIN-KNOW-FORM Biểu mẫu tri thức — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.
- S-LEAVE-REVIEW Duyệt đơn xin nghỉ — Đơn nghỉ đã có sự kiện hệ thống LEAVE_REQUEST_*; thông báo thủ công không phù hợp ngữ cảnh duyệt.
- S-ADMIN-ROLES Vai trò — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.
- S-ADMIN-ROLE-CREATE Tạo vai trò — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.
- S-ADMIN-ROLE-EDIT Sửa vai trò — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.
- S-ADMIN-ROLE-PERMS Quyền của vai trò — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.
- S-ADMIN-PERMS Danh mục quyền — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.
- S-ADMIN-PERM-EDIT Sửa quyền — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.
- S-ADMIN-POSITIONS Chức vụ — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.
- S-ADMIN-POSITION-CREATE Tạo chức vụ — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.
- S-ADMIN-POSITION-DETAIL Chi tiết chức vụ — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.
- S-ADMIN-POSITION-EDIT Sửa chức vụ — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.
- S-USER-LIST Người dùng — Quản trị tài khoản; không phải ngữ cảnh vận hành.
- S-USER-CREATE Tạo người dùng — Quản trị tài khoản; không phải ngữ cảnh vận hành.
- S-USER-EDIT Sửa người dùng — Quản trị tài khoản; không phải ngữ cảnh vận hành.
- S-USER-PROFILES Hồ sơ liên kết của người dùng — Quản trị tài khoản; không phải ngữ cảnh vận hành.
- S-USER-ROLES Vai trò của người dùng — Quản trị tài khoản; không phải ngữ cảnh vận hành.
- S-PLAN-ADDONS Cấu hình add-on gói học — Cấu hình gói; ít nhu cầu gửi.
- S-ENROLL-SCHEDULE Lịch của ghi danh (admin) — Đối tượng cá nhân hóa; sự kiện hệ thống đã phủ.
- S-CHAT Chat 1-1 — Màn khởi động.
- S-SESSION-SUPP Điểm danh bổ sung (theo buổi) — Màn phụ của buổi tập (bổ sung/học thử): đối tượng là lead/thủ tục, không phải nhóm người nhận.
- S-SESSION-SUPP-GLOBAL Điểm danh bổ sung (không gắn buổi) — Màn phụ của buổi tập (bổ sung/học thử): đối tượng là lead/thủ tục, không phải nhóm người nhận.
- S-SESSION-TRIAL Học viên học thử của buổi — Màn phụ của buổi tập (bổ sung/học thử): đối tượng là lead/thủ tục, không phải nhóm người nhận.
- S-HIST-STUDENT Lịch sử điểm danh học viên — Màn lịch sử chỉ đọc; thông báo chuyên cần do hệ thống sinh.
- S-HIST-COACH Lịch sử chấm công HLV — Màn lịch sử chỉ đọc; thông báo chuyên cần do hệ thống sinh.
- S-HIST-TRIAL Lịch sử học thử — Màn lịch sử chỉ đọc; thông báo chuyên cần do hệ thống sinh.
- S-PERSON-CREATE Thêm học viên/HLV — Quản trị tài khoản liên kết; không phải ngữ cảnh gửi.
- S-PERSON-USERS Tài khoản của person — Quản trị tài khoản liên kết; không phải ngữ cảnh gửi.
- S-COURSE-REGISTER-STUDENT Đăng ký gói cho học viên — Màn đăng ký/thương mại: người nhận là chính người dùng.
- S-WALLET-TOPUP-STAFF Nạp tiền trực tiếp cho học viên — Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng.
- S-WALLET-STUDENT Ví của học viên — Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng.
- S-WALLET-PENDING-STUDENT Yêu cầu nạp chờ của học viên — Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng.
- S-WALLET-TXN-STUDENT Giao dịch ví học viên — Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng.
- S-COURSE-REGISTER Đăng ký khóa học — Màn đăng ký/thương mại: người nhận là chính người dùng.
- S-COURSE-SCHEDULE-EDIT Sửa lịch học của khóa — Màn đăng ký/thương mại: người nhận là chính người dùng.
- S-MKT-OVERVIEW Marketing: Tổng quan — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.
- S-MKT-ENROLL Marketing: Tuyển sinh — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.
- S-MKT-LEADS Danh sách lead — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.
- S-MKT-LEAD-CREATE Tạo lead — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.
- S-MKT-LEAD-DETAIL Chi tiết lead — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.
- S-MKT-LEAD-EDIT Sửa lead — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.
- S-MKT-CONTENT Marketing: Nội dung — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.
- S-MKT-CONTENT-DETAIL Chi tiết nội dung — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.
- S-MKT-CONTENT-CREATE Khai báo nội dung — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.
- S-MKT-CONTENT-CREATE2 Khai báo chi tiết nội dung — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.
- S-MKT-CONTENT-PUB Nội dung đã đăng — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.
- S-MKT-CONTENT-GROWTH Lịch sử tăng trưởng nội dung — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.
- S-MKT-GROUPS Nhóm marketing — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.
- S-MKT-GROUP-DETAIL Chi tiết nhóm marketing — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.
- S-MKT-GROUP-KPI KPI nhóm marketing — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.
- S-MKT-TEAM Đội ngũ marketing — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.
- S-MKT-STAFF-DETAIL Chi tiết nhân sự marketing — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.
- S-MKT-STAFF-CREATE Thêm nhân sự marketing — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.
- S-MKT-SETTINGS Thông số marketing — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.
- S-MKT-SOCIAL Tài khoản mạng xã hội — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.
- S-MKT-SOCIAL-DETAIL Chi tiết tài khoản MXH — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.
- S-MKT-SOCIAL-CREATE Thêm tài khoản MXH — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.
- S-MKT-SOCIAL-CONNECT Kết nối tài khoản MXH — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.
- S-HOME-SUPPORT Hỗ trợ khách hàng — Màn điều hướng chung/hỗ trợ.
- S-ADMIN-SENSOR Luồng cảm biến MQTT — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.
- S-SPAR-LOBBY Sảnh đối kháng — Đối kháng/luyện tập thời gian thực: không có đối tượng thông báo; ngoài phạm vi.
- S-SPAR-ROOM Phòng đối kháng — Đối kháng/luyện tập thời gian thực: không có đối tượng thông báo; ngoài phạm vi.
- S-SPAR-PRACTICE-LOBBY Sảnh luyện tập (nhập mã 4 số) — Đối kháng/luyện tập thời gian thực: không có đối tượng thông báo; ngoài phạm vi.
- S-SPAR-PRACTICE-ROOM Phòng luyện tập — Đối kháng/luyện tập thời gian thực: không có đối tượng thông báo; ngoài phạm vi.
- S-SPAR-TKD-PRACTICE-LOBBY Sảnh luyện tập (alias /tkd) — Đối kháng/luyện tập thời gian thực: không có đối tượng thông báo; ngoài phạm vi.
- S-SPAR-TKD-PRACTICE-ROOM Phòng luyện tập (alias /tkd) — Đối kháng/luyện tập thời gian thực: không có đối tượng thông báo; ngoài phạm vi.
