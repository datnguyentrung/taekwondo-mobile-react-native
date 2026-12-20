# 02 — API & Feature Inventory

> Sinh bằng script từ source (`src/features/**`, bỏ `*.test.*`). Trạng thái: đã kiểm tra bằng đọc/regex source; **chưa** chạy trên thiết bị. Cột chiến lược/TTL là **đề xuất theo feature** (xem doc 03), cần rà từng endpoint ở P0. Query hook / màn hình sử dụng / query key chưa map tự động — bổ sung ở P0.

## Tổng hợp
- Call-site literal: **350** (PUT 43, GET 157, POST 103, DELETE 33, PATCH 14)
- Endpoint duy nhất (METHOD + path): **333**
- Call-site endpoint không phải literal (cần xem tay): **6**
- Feature có gọi API: **38**
- Đã persistent cache: `GET /courses` (không search) và lịch sử mua khóa học theo person; `activity_feature_snapshot` (feature flags) riêng.

Phân loại đề xuất (call-site): S0: 213, S1: 74, S2: 62, S5: 1

## Bảng endpoint

| STT | Feature | Method | Endpoint | File:dòng | Cache hiện tại | Chiến lược | Policy/TTL | Lý do |
|---|---|---|---|---|---|---|---|---|
| 1 | activities | PUT | `/activity-features/` | activities/featureFlags.ts:73 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 2 | activities | GET | `/activity-features/snapshot` | activities/services/useFeatureFlagRuntime.ts:55 | memory | S5 | — | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 3 | announcement | GET | `{}/{}` | announcement/api/announcementApi.ts:125 | memory | S2 | SHORT | Đọc, dùng lại giữa màn hình |
| 4 | announcement | GET | `{}/{}/recipients` | announcement/api/announcementApi.ts:137 | memory | S2 | SHORT | Đọc, dùng lại giữa màn hình |
| 5 | announcement | POST | `{}/{}/remind-unread` | announcement/api/announcementApi.ts:159 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 6 | announcement | POST | `{}/{}/retry` | announcement/api/announcementApi.ts:221 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 7 | announcement | POST | `{}/{}/revoke` | announcement/api/announcementApi.ts:148 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 8 | announcement | GET | `{}/capabilities` | announcement/api/announcementApi.ts:44 | memory | S2 | SHORT | Đọc, dùng lại giữa màn hình |
| 9 | announcement | POST | `{}/preview` | announcement/api/announcementApi.ts:83 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 10 | announcement | GET | `{}/requests/{}` | announcement/api/announcementApi.ts:103 | memory | S2 | SHORT | Đọc, dùng lại giữa màn hình |
| 11 | announcement | POST | `{}/scheduled` | announcement/api/announcementApi.ts:169 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 12 | announcement | GET | `{}/scheduled` | announcement/api/announcementApi.ts:180 | memory | S2 | SHORT | Đọc, dùng lại giữa màn hình |
| 13 | announcement | GET | `{}/scheduled/{}` | announcement/api/announcementApi.ts:191 | memory | S2 | SHORT | Đọc, dùng lại giữa màn hình |
| 14 | announcement | PUT | `{}/scheduled/{}` | announcement/api/announcementApi.ts:202 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 15 | announcement | DELETE | `{}/scheduled/{}` | announcement/api/announcementApi.ts:217 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 16 | announcement | POST | `{}/scheduled/{}/cancel` | announcement/api/announcementApi.ts:210 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 17 | announcement | POST | `{}/send` | announcement/api/announcementApi.ts:92 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 18 | announcement | GET | `{}/targets` | announcement/api/announcementApi.ts:60 | memory | S2 | SHORT | Đọc, dùng lại giữa màn hình |
| 19 | announcement | POST | `{}/targets/validate` | announcement/api/announcementApi.ts:71 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 20 | authentication | GET | `/auth-sessions` | authentication/api/authSessionApi.ts:14 | memory | S0 | NONE | Xác thực/sinh trắc/tài chính/realtime |
| 21 | authentication | POST | `/auth-sessions` | authentication/api/authSessionApi.ts:22 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 22 | authentication | GET | `/auth-sessions/{}` | authentication/api/authSessionApi.ts:18 | memory | S0 | NONE | Xác thực/sinh trắc/tài chính/realtime |
| 23 | authentication | PUT | `/auth-sessions/{}` | authentication/api/authSessionApi.ts:26 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 24 | authentication | DELETE | `/auth-sessions/{}` | authentication/api/authSessionApi.ts:30 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 25 | authentication | GET | `/auth/account` | authentication/api/authApi.ts:42 | memory | S0 | NONE | Xác thực/sinh trắc/tài chính/realtime |
| 26 | authentication | POST | `/auth/change-password` | authentication/api/authApi.ts:100 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 27 | authentication | GET | `/auth/contexts` | authentication/api/authApi.ts:60 | memory | S0 | NONE | Xác thực/sinh trắc/tài chính/realtime |
| 28 | authentication | POST | `/auth/logout-all` | authentication/api/authApi.ts:73 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 29 | authentication | POST | `/auth/mobile/login` | authentication/api/authApi.ts:22 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 30 | authentication | POST | `/auth/mobile/logout` | authentication/api/authApi.ts:30 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 31 | authentication | POST | `/auth/mobile/refresh` | authentication/api/authApi.ts:34 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 32 | authentication | POST | `/auth/mobile/tenants/select` | authentication/api/authApi.ts:52 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 33 | authentication | POST | `/auth/password-reset/complete` | authentication/api/authApi.ts:97 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 34 | authentication | POST | `/auth/password-reset/options` | authentication/api/authApi.ts:85 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 35 | authentication | POST | `/auth/password-reset/send` | authentication/api/authApi.ts:89 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 36 | authentication | POST | `/auth/password-reset/verify` | authentication/api/authApi.ts:93 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 37 | authentication | GET | `/auth/recovery-emails` | authentication/api/authApi.ts:103 | memory | S0 | NONE | Xác thực/sinh trắc/tài chính/realtime |
| 38 | authentication | POST | `/auth/recovery-emails/{}/send` | authentication/api/authApi.ts:107 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 39 | authentication | POST | `/auth/recovery-emails/{}/verify` | authentication/api/authApi.ts:111 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 40 | authentication | GET | `/auth/sessions` | authentication/api/authApi.ts:81 | memory | S0 | NONE | Xác thực/sinh trắc/tài chính/realtime |
| 41 | authentication | POST | `/auth/switch-context` | authentication/api/authApi.ts:65 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 42 | authentication | GET | `/auth/tenants` | authentication/api/authApi.ts:47 | memory | S0 | NONE | Xác thực/sinh trắc/tài chính/realtime |
| 43 | authentication | POST | `/auth/update-fcm` | authentication/api/authApi.ts:77 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 44 | belt-exam | GET | `/belt-exams` | belt-exam/api/beltExamApi.ts:14 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 45 | belt-exam | POST | `/belt-exams` | belt-exam/api/beltExamApi.ts:22 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 46 | belt-exam | GET | `/belt-exams/{}` | belt-exam/api/beltExamApi.ts:18 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 47 | belt-exam | PUT | `/belt-exams/{}` | belt-exam/api/beltExamApi.ts:26 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 48 | belt-exam | DELETE | `/belt-exams/{}` | belt-exam/api/beltExamApi.ts:30 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 49 | belt-exam | POST | `/belt-exams/{}/publish` | belt-exam/api/beltExamApi.ts:33 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 50 | belt-exam | POST | `/belt-exams/publish-batch` | belt-exam/api/beltExamApi.ts:37 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 51 | branch | GET | `/branches` | branch/api/branchApi.ts:14 | memory | S2 | LONG | Đọc, dùng lại giữa màn hình |
| 52 | branch | POST | `/branches` | branch/api/branchApi.ts:22 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 53 | branch | GET | `/branches/{}` | branch/api/branchApi.ts:18 | memory | S2 | LONG | Đọc, dùng lại giữa màn hình |
| 54 | branch | PUT | `/branches/{}` | branch/api/branchApi.ts:26 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 55 | branch | DELETE | `/branches/{}` | branch/api/branchApi.ts:30 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 56 | check-in | POST | `/coach-timesheets/{}/check-out` | check-in/services/attendanceContextActions.ts:36 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 57 | check-in | POST | `/coach-timesheets/check-in` | check-in/services/attendanceContextActions.ts:24 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 58 | check-in | POST | `/face-check-in` | check-in/services/faceCheckInApi.ts:305 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 59 | check-in | POST | `/leave-requests` | check-in/services/attendanceContextActions.ts:42 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 60 | check-in | POST | `/session-attendances` | check-in/services/attendanceContextActions.ts:16 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 61 | check-in | POST | `/session-attendances/{}/check-out` | check-in/services/attendanceContextActions.ts:33 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 62 | class-session | GET | `/class-sessions` | class-session/api/classSessionApi.ts:25 | memory | S2 | SHORT | Đọc, dùng lại giữa màn hình |
| 63 | class-session | POST | `/class-sessions` | class-session/api/classSessionApi.ts:59 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 64 | class-session | GET | `/class-sessions/{}` | class-session/api/classSessionApi.ts:35 | memory | S2 | SHORT | Đọc, dùng lại giữa màn hình |
| 65 | class-session | PUT | `/class-sessions/{}` | class-session/api/classSessionApi.ts:63 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 66 | class-session | PUT | `/class-sessions/{}` | class-session/api/classSessionApi.ts:74 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 67 | class-session | DELETE | `/class-sessions/{}` | class-session/api/classSessionApi.ts:77 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 68 | class-session | POST | `/class-sessions/{}/attendance-reopen` | class-session/api/classSessionApi.ts:67 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 69 | class-session | GET | `/courses/{}/eligible-coaches` | class-session/api/classSessionApi.ts:52 | memory | S2 | SHORT | Đọc, dùng lại giữa màn hình |
| 70 | class-session | GET | `/courses/{}/session-creation-context` | class-session/api/classSessionApi.ts:42 | memory | S2 | SHORT | Đọc, dùng lại giữa màn hình |
| 71 | coach-timesheet | GET | `/coach-timesheets` | coach-timesheet/api/coachTimesheetApi.ts:13 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 72 | coach-timesheet | POST | `/coach-timesheets` | coach-timesheet/api/coachTimesheetApi.ts:21 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 73 | coach-timesheet | GET | `/coach-timesheets/{}` | coach-timesheet/api/coachTimesheetApi.ts:17 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 74 | coach-timesheet | PUT | `/coach-timesheets/{}` | coach-timesheet/api/coachTimesheetApi.ts:25 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 75 | coach-timesheet | DELETE | `/coach-timesheets/{}` | coach-timesheet/api/coachTimesheetApi.ts:29 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 76 | course | POST | `/course-schedules` | course/api/courseApi.ts:53 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 77 | course | PUT | `/course-schedules/{}` | course/api/courseApi.ts:64 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 78 | course | DELETE | `/course-schedules/{}` | course/api/courseApi.ts:78 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 79 | course | GET | `/course-schedules/{}/type-change-policy` | course/api/courseApi.ts:72 | memory | S2 | STANDARD | Đọc, dùng lại giữa màn hình |
| 80 | course | GET | `/courses` | course/api/courseApi.ts:18 | SQLite | S2 | STANDARD | Đọc, dùng lại giữa màn hình |
| 81 | course | POST | `/courses` | course/api/courseApi.ts:32 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 82 | course | GET | `/courses/{}` | course/api/courseApi.ts:25 | memory | S2 | STANDARD | Đọc, dùng lại giữa màn hình |
| 83 | course | PUT | `/courses/{}` | course/api/courseApi.ts:42 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 84 | course | DELETE | `/courses/{}` | course/api/courseApi.ts:86 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 85 | course-purchase | GET | `/course-purchases` | course-purchase/api/coursePurchaseApi.ts:15 | memory | S2 | STANDARD | Đọc, dùng lại giữa màn hình |
| 86 | course-purchase | POST | `/course-purchases` | course-purchase/api/coursePurchaseApi.ts:23 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 87 | course-purchase | GET | `/course-purchases/{}` | course-purchase/api/coursePurchaseApi.ts:19 | memory | S2 | STANDARD | Đọc, dùng lại giữa màn hình |
| 88 | course-purchase | PUT | `/course-purchases/{}` | course-purchase/api/coursePurchaseApi.ts:27 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 89 | course-purchase | DELETE | `/course-purchases/{}` | course-purchase/api/coursePurchaseApi.ts:39 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 90 | course-purchase | GET | `/course-purchases/history/persons/{}` | course-purchase/api/coursePurchaseApi.ts:33 | SQLite | S2 | STANDARD | Đọc, dùng lại giữa màn hình |
| 91 | course-staff-assignment | GET | `/course-staff-assignments` | course-staff-assignment/api/courseStaffAssignmentApi.ts:13 | memory | S2 | STANDARD | Đọc, dùng lại giữa màn hình |
| 92 | course-staff-assignment | POST | `/course-staff-assignments` | course-staff-assignment/api/courseStaffAssignmentApi.ts:29 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 93 | course-staff-assignment | GET | `/course-staff-assignments/{}` | course-staff-assignment/api/courseStaffAssignmentApi.ts:20 | memory | S2 | STANDARD | Đọc, dùng lại giữa màn hình |
| 94 | course-staff-assignment | PUT | `/course-staff-assignments/{}` | course-staff-assignment/api/courseStaffAssignmentApi.ts:40 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 95 | course-staff-assignment | DELETE | `/course-staff-assignments/{}` | course-staff-assignment/api/courseStaffAssignmentApi.ts:53 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 96 | course-staff-assignment | PUT | `/course-staff-assignments/{}/end` | course-staff-assignment/api/courseStaffAssignmentApi.ts:47 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 97 | crm | GET | `/leads` | crm/api/crm.api.ts:169 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 98 | crm | POST | `/leads` | crm/api/crm.api.ts:191 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 99 | crm | GET | `/leads/{}` | crm/api/crm.api.ts:184 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 100 | crm | PUT | `/leads/{}` | crm/api/crm.api.ts:199 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 101 | crm | DELETE | `/leads/{}` | crm/api/crm.api.ts:223 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 102 | crm | PATCH | `/leads/{}/assignee` | crm/api/crm.api.ts:212 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 103 | crm | GET | `/leads/referrers` | crm/api/crm.api.ts:231 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 104 | crm | GET | `/trial-registrations` | crm/api/crm.api.ts:247 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 105 | crm | POST | `/trial-registrations` | crm/api/crm.api.ts:272 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 106 | crm | GET | `/trial-registrations/{}` | crm/api/crm.api.ts:263 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 107 | crm | PUT | `/trial-registrations/{}` | crm/api/crm.api.ts:283 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 108 | device-management | GET | `/device-events` | device-management/api/deviceApi.ts:41 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 109 | device-management | PATCH | `/device-events/{}/acknowledge` | device-management/api/deviceApi.ts:42 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 110 | device-management | PATCH | `/device-events/{}/resolve` | device-management/api/deviceApi.ts:43 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 111 | device-management | POST | `/device-provisioning/claim` | device-management/api/deviceApi.ts:36 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 112 | device-management | GET | `/device-runtime/bootstrap` | device-management/api/deviceApi.ts:38 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 113 | device-management | GET | `/devices` | device-management/api/deviceApi.ts:20 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 114 | device-management | POST | `/devices` | device-management/api/deviceApi.ts:21 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 115 | device-management | GET | `/devices/{}` | device-management/api/deviceApi.ts:22 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 116 | device-management | PUT | `/devices/{}` | device-management/api/deviceApi.ts:23 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 117 | device-management | DELETE | `/devices/{}` | device-management/api/deviceApi.ts:24 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 118 | device-management | PUT | `/devices/{}/configuration` | device-management/api/deviceApi.ts:34 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 119 | device-management | POST | `/devices/{}/credentials/revoke` | device-management/api/deviceApi.ts:33 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 120 | device-management | PATCH | `/devices/{}/lifecycle` | device-management/api/deviceApi.ts:25 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 121 | device-management | POST | `/devices/{}/provisioning-codes` | device-management/api/deviceApi.ts:26 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 122 | enrollment-addon-purchase | GET | `/enrollment-addon-purchases` | enrollment-addon-purchase/api/enrollmentAddonPurchaseApi.ts:4 | memory | S2 | STANDARD | Đọc, dùng lại giữa màn hình |
| 123 | enrollment-addon-purchase | GET | `/enrollment-addon-purchases/{}` | enrollment-addon-purchase/api/enrollmentAddonPurchaseApi.ts:4 | memory | S2 | STANDARD | Đọc, dùng lại giữa màn hình |
| 124 | enrollment-schedule-change-request | POST | `{}/{}/approve` | enrollment-schedule-change-request/api/enrollmentScheduleChangeRequestApi.ts:21 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 125 | enrollment-schedule-change-request | POST | `{}/{}/reject` | enrollment-schedule-change-request/api/enrollmentScheduleChangeRequestApi.ts:24 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 126 | enrollment-schedule-change-request | GET | `{}/options` | enrollment-schedule-change-request/api/enrollmentScheduleChangeRequestApi.ts:13 | memory | S2 | SHORT | Đọc, dùng lại giữa màn hình |
| 127 | facebook | GET | `/facebook/post-insights` | facebook/api/facebookApi.ts:21 | memory | S0 | NONE | Xác thực/sinh trắc/tài chính/realtime |
| 128 | facebook | GET | `/facebook/video-insights` | facebook/api/facebookApi.ts:17 | memory | S0 | NONE | Xác thực/sinh trắc/tài chính/realtime |
| 129 | facebook | GET | `/facebook/webhook` | facebook/api/facebookApi.ts:13 | memory | S0 | NONE | Xác thực/sinh trắc/tài chính/realtime |
| 130 | facebook | POST | `/facebook/webhook` | facebook/api/facebookApi.ts:25 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 131 | fitness | GET | `/fitness` | fitness/api/fitnessApi.ts:16 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 132 | fitness | POST | `/fitness` | fitness/api/fitnessApi.ts:24 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 133 | fitness | GET | `/fitness` | fitness/api/fitnessApi.ts:35 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 134 | fitness | POST | `/fitness-records` | fitness/api/fitnessRecordApi.ts:14 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 135 | fitness | GET | `/fitness-records` | fitness/api/fitnessRecordApi.ts:29 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 136 | fitness | PUT | `/fitness-records/{}` | fitness/api/fitnessRecordApi.ts:18 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 137 | fitness | DELETE | `/fitness-records/{}` | fitness/api/fitnessRecordApi.ts:22 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 138 | fitness | GET | `/fitness-records/{}` | fitness/api/fitnessRecordApi.ts:25 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 139 | fitness | GET | `/fitness/{}` | fitness/api/fitnessApi.ts:20 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 140 | fitness | PUT | `/fitness/{}` | fitness/api/fitnessApi.ts:28 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 141 | fitness | DELETE | `/fitness/{}` | fitness/api/fitnessApi.ts:32 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 142 | knowledge | POST | `/knowledge/documents` | knowledge/api/knowledgeApi.ts:87 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 143 | knowledge | POST | `/knowledge/faq` | knowledge/api/knowledgeApi.ts:96 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 144 | knowledge | POST | `/knowledge/forms/{}` | knowledge/api/knowledgeApi.ts:66 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 145 | knowledge | GET | `/knowledge/items` | knowledge/api/knowledgeApi.ts:101 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 146 | knowledge | GET | `/knowledge/items/{}` | knowledge/api/knowledgeApi.ts:108 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 147 | knowledge | POST | `/knowledge/items/{}/approve` | knowledge/api/knowledgeApi.ts:118 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 148 | knowledge | POST | `/knowledge/items/{}/archive` | knowledge/api/knowledgeApi.ts:136 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 149 | knowledge | POST | `/knowledge/items/{}/publish` | knowledge/api/knowledgeApi.ts:131 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 150 | knowledge | POST | `/knowledge/items/{}/reject` | knowledge/api/knowledgeApi.ts:123 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 151 | knowledge | POST | `/knowledge/items/{}/submit` | knowledge/api/knowledgeApi.ts:113 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 152 | knowledge | POST | `/knowledge/rich-text` | knowledge/api/knowledgeApi.ts:74 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 153 | leaderboard | GET | `/leaderboards/quarter` | leaderboard/api/leaderboardApi.ts:17 | memory | S2 | SHORT | Đọc, dùng lại giữa màn hình |
| 154 | leaderboard | GET | `/leaderboards/quarter/fitness` | leaderboard/api/leaderboardApi.ts:13 | memory | S2 | SHORT | Đọc, dùng lại giữa màn hình |
| 155 | leave-request | GET | `/leave-requests` | leave-request/api/leaveRequestApi.ts:20 | memory | S2 | SHORT | Đọc, dùng lại giữa màn hình |
| 156 | leave-request | POST | `/leave-requests` | leave-request/api/leaveRequestApi.ts:41 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 157 | leave-request | GET | `/leave-requests/{}` | leave-request/api/leaveRequestApi.ts:31 | memory | S2 | SHORT | Đọc, dùng lại giữa màn hình |
| 158 | leave-request | POST | `/leave-requests/{}/approve` | leave-request/api/leaveRequestApi.ts:49 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 159 | leave-request | POST | `/leave-requests/{}/cancel` | leave-request/api/leaveRequestApi.ts:63 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 160 | leave-request | POST | `/leave-requests/{}/reject` | leave-request/api/leaveRequestApi.ts:56 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 161 | leave-request | GET | `/leave-requests/makeup-options` | leave-request/api/leaveRequestApi.ts:35 | memory | S2 | SHORT | Đọc, dùng lại giữa màn hình |
| 162 | leave-request | GET | `/leave-requests/pending-count` | leave-request/api/leaveRequestApi.ts:27 | memory | S2 | SHORT | Đọc, dùng lại giữa màn hình |
| 163 | leave-request | POST | `/leave-requests/student` | leave-request/api/leaveRequestApi.ts:45 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 164 | marketing | GET | `/leads` | marketing/api/marketing.api.ts:294 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 165 | marketing | GET | `/leads/{}` | marketing/api/marketing.api.ts:298 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 166 | marketing | PUT | `/leads/{}` | marketing/api/marketing.api.ts:302 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 167 | marketing | PUT | `/leads/{}` | marketing/api/marketing.api.ts:306 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 168 | marketing | GET | `/marketing/alert-rules` | marketing/api/marketing.api.ts:314 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 169 | marketing | PATCH | `/marketing/alert-rules/{}` | marketing/api/marketing.api.ts:318 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 170 | marketing | GET | `/marketing/contents` | marketing/api/marketing.api.ts:206 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 171 | marketing | POST | `/marketing/contents` | marketing/api/marketing.api.ts:214 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 172 | marketing | POST | `/marketing/contents` | marketing/api/socialAccounts.api.ts:59 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 173 | marketing | GET | `/marketing/contents/{}` | marketing/api/marketing.api.ts:210 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 174 | marketing | PATCH | `/marketing/contents/{}` | marketing/api/marketing.api.ts:227 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 175 | marketing | DELETE | `/marketing/contents/{}` | marketing/api/marketing.api.ts:231 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 176 | marketing | PUT | `/marketing/contents/{}/contributors` | marketing/api/marketing.api.ts:266 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 177 | marketing | GET | `/marketing/contents/{}/metrics/growth` | marketing/api/marketing.api.ts:262 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 178 | marketing | GET | `/marketing/contents/{}/metrics/history` | marketing/api/marketing.api.ts:248 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 179 | marketing | POST | `/marketing/contents/{}/sync` | marketing/api/marketing.api.ts:235 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 180 | marketing | GET | `/marketing/dashboard/acquisition-sources` | marketing/api/marketing.api.ts:63 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 181 | marketing | GET | `/marketing/dashboard/alerts` | marketing/api/marketing.api.ts:71 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 182 | marketing | GET | `/marketing/dashboard/content-performance` | marketing/api/marketing.api.ts:67 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 183 | marketing | GET | `/marketing/dashboard/overview` | marketing/api/marketing.api.ts:51 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 184 | marketing | GET | `/marketing/dashboard/recruitment-funnel` | marketing/api/marketing.api.ts:59 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 185 | marketing | GET | `/marketing/dashboard/recruitment-trends` | marketing/api/marketing.api.ts:55 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 186 | marketing | GET | `/marketing/dashboard/summary` | marketing/api/marketing.api.ts:81 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 187 | marketing | GET | `/marketing/performance/users` | marketing/api/marketing.api.ts:75 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 188 | marketing | GET | `/marketing/performance/users` | marketing/api/marketing.api.ts:166 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 189 | marketing | GET | `/marketing/performance/users` | marketing/api/marketing.api.ts:170 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 190 | marketing | GET | `/marketing/performance/users/{}` | marketing/api/marketing.api.ts:174 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 191 | marketing | GET | `/marketing/referrals/users/{}/link` | marketing/api/marketing.api.ts:286 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 192 | marketing | GET | `/marketing/referrals/users/{}/statistics` | marketing/api/marketing.api.ts:282 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 193 | marketing | GET | `/marketing/social-accounts` | marketing/api/socialAccounts.api.ts:35 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 194 | marketing | POST | `/marketing/social-accounts` | marketing/api/socialAccounts.api.ts:45 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 195 | marketing | GET | `/marketing/social-accounts/{}` | marketing/api/socialAccounts.api.ts:38 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 196 | marketing | PUT | `/marketing/social-accounts/{}` | marketing/api/socialAccounts.api.ts:44 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 197 | marketing | GET | `/marketing/social-accounts/{}/metrics/trend` | marketing/api/socialAccounts.api.ts:61 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 198 | marketing | POST | `/marketing/social-accounts/{}/posts/resolve` | marketing/api/socialAccounts.api.ts:57 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 199 | marketing | PATCH | `/marketing/social-accounts/{}/status` | marketing/api/socialAccounts.api.ts:51 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 200 | marketing | DELETE | `/marketing/social-accounts/{}/token` | marketing/api/socialAccounts.api.ts:48 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 201 | marketing | PUT | `/marketing/social-accounts/{}/token` | marketing/api/socialAccounts.api.ts:49 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 202 | marketing | POST | `/marketing/social-accounts/{}/verify` | marketing/api/socialAccounts.api.ts:52 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 203 | marketing | GET | `/marketing/social-accounts/brief` | marketing/api/marketing.api.ts:274 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 204 | marketing | POST | `/marketing/social-accounts/verify-token` | marketing/api/socialAccounts.api.ts:54 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 205 | marketing | GET | `/marketing/targets` | marketing/api/marketing.api.ts:182 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 206 | marketing | POST | `/marketing/targets` | marketing/api/marketing.api.ts:186 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 207 | marketing | PUT | `/marketing/targets/{}` | marketing/api/marketing.api.ts:190 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 208 | marketing | GET | `/marketing/targets/teams/{}/progress` | marketing/api/marketing.api.ts:194 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 209 | marketing | GET | `/marketing/targets/users/{}/progress` | marketing/api/marketing.api.ts:198 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 210 | marketing | GET | `/marketing/teams` | marketing/api/marketing.api.ts:100 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 211 | marketing | POST | `/marketing/teams` | marketing/api/marketing.api.ts:112 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 212 | marketing | GET | `/marketing/teams` | marketing/api/socialAccounts.api.ts:41 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 213 | marketing | GET | `/marketing/teams/{}` | marketing/api/marketing.api.ts:108 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 214 | marketing | PUT | `/marketing/teams/{}` | marketing/api/marketing.api.ts:116 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 215 | marketing | PUT | `/marketing/teams/{}/leader` | marketing/api/marketing.api.ts:154 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 216 | marketing | GET | `/marketing/teams/{}/members` | marketing/api/marketing.api.ts:127 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 217 | marketing | POST | `/marketing/teams/{}/members` | marketing/api/marketing.api.ts:136 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 218 | marketing | DELETE | `/marketing/teams/{}/members/{}` | marketing/api/marketing.api.ts:140 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 219 | marketing | PATCH | `/marketing/teams/{}/members/{}/role` | marketing/api/marketing.api.ts:147 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 220 | marketing | GET | `/marketing/teams/{}/performance` | marketing/api/marketing.api.ts:120 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 221 | marketing | PATCH | `/marketing/teams/{}/status` | marketing/api/marketing.api.ts:158 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 222 | marketing | GET | `/marketing/teams/brief` | marketing/api/marketing.api.ts:104 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 223 | notification | POST | `/notification-recipients` | notification/api/notificationRecipientApi.ts:63 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 224 | notification | GET | `/notification-recipients/{}` | notification/api/notificationRecipientApi.ts:42 | memory | S2 | SHORT | Đọc, dùng lại giữa màn hình |
| 225 | notification | PUT | `/notification-recipients/{}` | notification/api/notificationRecipientApi.ts:74 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 226 | notification | DELETE | `/notification-recipients/{}` | notification/api/notificationRecipientApi.ts:82 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 227 | notification | PATCH | `/notification-recipients/{}/read` | notification/api/notificationRecipientApi.ts:49 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 228 | notification | GET | `/notification-recipients/mine` | notification/api/notificationRecipientApi.ts:20 | memory | S2 | SHORT | Đọc, dùng lại giữa màn hình |
| 229 | notification | GET | `/notification-recipients/mine/{}` | notification/api/notificationRecipientApi.ts:35 | memory | S2 | SHORT | Đọc, dùng lại giữa màn hình |
| 230 | notification | PATCH | `/notification-recipients/mine/read-all` | notification/api/notificationRecipientApi.ts:56 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 231 | notification | GET | `/notification-recipients/mine/unread-count` | notification/api/notificationRecipientApi.ts:28 | memory | S2 | SHORT | Đọc, dùng lại giữa màn hình |
| 232 | notification | GET | `/notifications` | notification/api/notificationApi.ts:14 | memory | S2 | SHORT | Đọc, dùng lại giữa màn hình |
| 233 | notification | POST | `/notifications` | notification/api/notificationApi.ts:22 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 234 | notification | GET | `/notifications/{}` | notification/api/notificationApi.ts:27 | memory | S2 | SHORT | Đọc, dùng lại giữa màn hình |
| 235 | notification | PUT | `/notifications/{}` | notification/api/notificationApi.ts:37 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 236 | notification | DELETE | `/notifications/{}` | notification/api/notificationApi.ts:45 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 237 | notification | GET | `/notifications/policies` | notification/api/notificationPolicyApi.ts:21 | memory | S2 | SHORT | Đọc, dùng lại giữa màn hình |
| 238 | notification | PUT | `/notifications/policies/{}` | notification/api/notificationPolicyApi.ts:29 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 239 | notification | DELETE | `/notifications/policies/{}` | notification/api/notificationPolicyApi.ts:37 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 240 | notification | GET | `/notifications/preferences/mine` | notification/api/notificationPolicyApi.ts:41 | memory | S2 | SHORT | Đọc, dùng lại giữa màn hình |
| 241 | notification | PUT | `/notifications/preferences/mine/{}` | notification/api/notificationPolicyApi.ts:49 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 242 | permissions | GET | `/permissions` | permissions/api/permissionApi.ts:14 | memory | S2 | STATIC | Đọc, dùng lại giữa màn hình |
| 243 | permissions | POST | `/permissions` | permissions/api/permissionApi.ts:22 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 244 | permissions | GET | `/permissions/{}` | permissions/api/permissionApi.ts:18 | memory | S2 | STATIC | Đọc, dùng lại giữa màn hình |
| 245 | permissions | PUT | `/permissions/{}` | permissions/api/permissionApi.ts:26 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 246 | permissions | DELETE | `/permissions/{}` | permissions/api/permissionApi.ts:30 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 247 | person | GET | `/persons` | person/api/personApi.ts:22 | memory | S1 | SHORT | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 248 | person | GET | `/persons` | person/api/personApi.ts:26 | memory | S1 | SHORT | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 249 | person | POST | `/persons` | person/api/personApi.ts:45 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 250 | person | GET | `/persons/{}` | person/api/personApi.ts:31 | memory | S1 | SHORT | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 251 | person | PUT | `/persons/{}` | person/api/personApi.ts:49 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 252 | person | DELETE | `/persons/{}` | person/api/personApi.ts:53 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 253 | person | PATCH | `/persons/{}/face-embedding` | person/api/personApi.ts:67 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 254 | person | DELETE | `/persons/{}/face-embedding` | person/api/personApi.ts:78 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 255 | person | GET | `/persons/{}/face-image-url` | person/api/personApi.ts:74 | memory | S1 | SHORT | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 256 | person | GET | `/persons/by-code/{}` | person/api/personApi.ts:39 | memory | S1 | SHORT | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 257 | person | POST | `/persons/identify` | person/api/personApi.ts:59 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 258 | person | GET | `/user-persons` | person/api/userPersonApi.ts:14 | memory | S1 | SHORT | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 259 | person | POST | `/user-persons` | person/api/userPersonApi.ts:22 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 260 | person | GET | `/user-persons/{}` | person/api/userPersonApi.ts:18 | memory | S1 | SHORT | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 261 | person | PUT | `/user-persons/{}` | person/api/userPersonApi.ts:26 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 262 | person | DELETE | `/user-persons/{}` | person/api/userPersonApi.ts:30 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 263 | position | GET | `/positions` | position/api/positionApi.ts:13 | memory | S2 | STATIC | Đọc, dùng lại giữa màn hình |
| 264 | position | POST | `/positions` | position/api/positionApi.ts:21 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 265 | position | GET | `/positions/{}` | position/api/positionApi.ts:17 | memory | S2 | STATIC | Đọc, dùng lại giữa màn hình |
| 266 | position | PUT | `/positions/{}` | position/api/positionApi.ts:25 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 267 | position | DELETE | `/positions/{}` | position/api/positionApi.ts:32 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 268 | position | POST | `/positions/{}/persons` | position/api/positionApi.ts:29 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 269 | roles | GET | `/role-permissions` | roles/api/rolePermissionApi.ts:15 | memory | S2 | STATIC | Đọc, dùng lại giữa màn hình |
| 270 | roles | POST | `/role-permissions` | roles/api/rolePermissionApi.ts:25 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 271 | roles | GET | `/role-permissions/{}/{}` | roles/api/rolePermissionApi.ts:19 | memory | S2 | STATIC | Đọc, dùng lại giữa màn hình |
| 272 | roles | DELETE | `/role-permissions/{}/{}` | roles/api/rolePermissionApi.ts:29 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 273 | roles | GET | `/roles` | roles/api/roleApi.ts:14 | memory | S2 | STATIC | Đọc, dùng lại giữa màn hình |
| 274 | roles | POST | `/roles` | roles/api/roleApi.ts:22 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 275 | roles | GET | `/roles/{}` | roles/api/roleApi.ts:18 | memory | S2 | STATIC | Đọc, dùng lại giữa màn hình |
| 276 | roles | PUT | `/roles/{}` | roles/api/roleApi.ts:26 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 277 | roles | DELETE | `/roles/{}` | roles/api/roleApi.ts:30 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 278 | roles | PUT | `/roles/{}/permissions` | roles/api/rolePermissionApi.ts:32 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 279 | roles | GET | `/user-roles` | roles/api/userRoleApi.ts:15 | memory | S2 | STATIC | Đọc, dùng lại giữa màn hình |
| 280 | roles | POST | `/user-roles` | roles/api/userRoleApi.ts:23 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 281 | roles | PUT | `/user-roles/{}` | roles/api/userRoleApi.ts:27 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 282 | roles | GET | `/user-roles/{}/{}` | roles/api/userRoleApi.ts:19 | memory | S2 | STATIC | Đọc, dùng lại giữa màn hình |
| 283 | roles | DELETE | `/user-roles/{}/{}` | roles/api/userRoleApi.ts:31 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 284 | session-attendance | GET | `/attendance-commands/{}` | session-attendance/api/sessionAttendanceApi.ts:73 | memory | S0 | NONE | Xác thực/sinh trắc/tài chính/realtime |
| 285 | session-attendance | GET | `/class-sessions/{}/evaluation` | session-attendance/api/sessionAttendanceApi.ts:44 | memory | S0 | NONE | Xác thực/sinh trắc/tài chính/realtime |
| 286 | session-attendance | GET | `/session-attendances` | session-attendance/api/sessionAttendanceApi.ts:19 | memory | S0 | NONE | Xác thực/sinh trắc/tài chính/realtime |
| 287 | session-attendance | POST | `/session-attendances` | session-attendance/api/sessionAttendanceApi.ts:27 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 288 | session-attendance | GET | `/session-attendances/{}` | session-attendance/api/sessionAttendanceApi.ts:23 | memory | S0 | NONE | Xác thực/sinh trắc/tài chính/realtime |
| 289 | session-attendance | PUT | `/session-attendances/{}` | session-attendance/api/sessionAttendanceApi.ts:34 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 290 | session-attendance | DELETE | `/session-attendances/{}` | session-attendance/api/sessionAttendanceApi.ts:41 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 291 | session-attendance | PATCH | `/session-attendances/{}/evaluation` | session-attendance/api/sessionAttendanceApi.ts:63 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 292 | session-attendance | PATCH | `/session-attendances/{}/status` | session-attendance/api/sessionAttendanceApi.ts:53 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 293 | sparring | POST | `/sparring/rooms` | sparring/data/sparringApi.ts:7 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 294 | sparring | GET | `/sparring/rooms/{}` | sparring/data/sparringApi.ts:8 | memory | S0 | NONE | Xác thực/sinh trắc/tài chính/realtime |
| 295 | sparring | POST | `/sparring/rooms/{}/socket-ticket` | sparring/data/sparringApi.ts:9 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 296 | sparring-practice | POST | `/sparring/practice-rooms` | sparring-practice/data/practiceApi.ts:24 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 297 | sparring-practice | GET | `/sparring/practice-rooms/{}` | sparring-practice/data/practiceApi.ts:30 | memory | S0 | NONE | Xác thực/sinh trắc/tài chính/realtime |
| 298 | sparring-practice | POST | `/sparring/practice-rooms/{}/socket-ticket` | sparring-practice/data/practiceApi.ts:36 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 299 | sparring-practice | POST | `/sparring/practice-rooms/{}/video-upload` | sparring-practice/data/practiceApi.ts:45 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 300 | sparring-practice | POST | `/sparring/practice-rooms/{}/video-upload-complete` | sparring-practice/data/practiceApi.ts:52 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 301 | student-enrollment | GET | `/student-enrollments` | student-enrollment/api/studentEnrollmentApi.ts:21 | memory | S2 | STANDARD | Đọc, dùng lại giữa màn hình |
| 302 | student-enrollment | POST | `/student-enrollments` | student-enrollment/api/studentEnrollmentApi.ts:29 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 303 | student-enrollment | GET | `/student-enrollments/{}` | student-enrollment/api/studentEnrollmentApi.ts:25 | memory | S2 | STANDARD | Đọc, dùng lại giữa màn hình |
| 304 | student-enrollment | PUT | `/student-enrollments/{}` | student-enrollment/api/studentEnrollmentApi.ts:33 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 305 | student-enrollment | DELETE | `/student-enrollments/{}` | student-enrollment/api/studentEnrollmentApi.ts:37 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 306 | student-enrollment | GET | `/student-enrollments/{}/bookings` | student-enrollment/api/studentSessionBookingApi.ts:6 | memory | S2 | STANDARD | Đọc, dùng lại giữa màn hình |
| 307 | student-enrollment | DELETE | `/student-enrollments/{}/bookings/{}` | student-enrollment/api/studentSessionBookingApi.ts:15 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 308 | student-enrollment | GET | `/student-enrollments/{}/bookings/leave-options` | student-enrollment/api/studentSessionBookingApi.ts:9 | memory | S2 | STANDARD | Đọc, dùng lại giữa màn hình |
| 309 | student-enrollment | GET | `/student-enrollments/{}/bookings/makeup-options` | student-enrollment/api/studentSessionBookingApi.ts:12 | memory | S2 | STANDARD | Đọc, dùng lại giữa màn hình |
| 310 | student-enrollment | GET | `/student-enrollments/course/{}/students` | student-enrollment/api/studentEnrollmentApi.ts:15 | memory | S2 | STANDARD | Đọc, dùng lại giữa màn hình |
| 311 | student-enrollment | GET | `/student-enrollments/student/{}` | student-enrollment/api/studentEnrollmentApi.ts:40 | memory | S2 | STANDARD | Đọc, dùng lại giữa màn hình |
| 312 | student-enrollment | GET | `/student-enrollments/student/{}/detailed` | student-enrollment/api/studentEnrollmentApi.ts:44 | memory | S2 | STANDARD | Đọc, dùng lại giữa màn hình |
| 313 | student-enrollment-schedule | GET | `/student-enrollment-schedules` | student-enrollment-schedule/api/studentEnrollmentScheduleApi.ts:6 | memory | S2 | STANDARD | Đọc, dùng lại giữa màn hình |
| 314 | student-enrollment-schedule | GET | `/student-enrollment-schedules/{}` | student-enrollment-schedule/api/studentEnrollmentScheduleApi.ts:9 | memory | S2 | STANDARD | Đọc, dùng lại giữa màn hình |
| 315 | training-plan | GET | `{}/{}` | training-plan/api/trainingPlanApi.ts:4 | memory | S2 | STANDARD | Đọc, dùng lại giữa màn hình |
| 316 | training-plan | PUT | `{}/{}` | training-plan/api/trainingPlanApi.ts:4 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 317 | training-plan | DELETE | `{}/{}` | training-plan/api/trainingPlanApi.ts:4 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 318 | training-plan | GET | `/training-plans` | training-plan/api/trainingPlanApi.ts:12 | memory | S2 | STANDARD | Đọc, dùng lại giữa màn hình |
| 319 | training-plan-registration | GET | `/training-plans/{}/registration-options` | training-plan-registration/api/trainingPlanRegistrationApi.ts:12 | memory | S2 | STANDARD | Đọc, dùng lại giữa màn hình |
| 320 | training-plan-registration | GET | `/training-plans/registration-catalog` | training-plan-registration/api/trainingPlanRegistrationApi.ts:6 | memory | S2 | STANDARD | Đọc, dùng lại giữa màn hình |
| 321 | tuition-payment | POST | `/tuition-payments` | tuition-payment/api/tuitionPaymentApi.ts:14 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 322 | tuition-payment | GET | `/tuition-payments` | tuition-payment/api/tuitionPaymentApi.ts:30 | memory | S0 | NONE | Xác thực/sinh trắc/tài chính/realtime |
| 323 | tuition-payment | GET | `/tuition-payments/history/{}` | tuition-payment/api/tuitionPaymentApi.ts:22 | memory | S0 | NONE | Xác thực/sinh trắc/tài chính/realtime |
| 324 | tuition-payment | GET | `/tuition-payments/history/enrollment/{}` | tuition-payment/api/tuitionPaymentApi.ts:26 | memory | S0 | NONE | Xác thực/sinh trắc/tài chính/realtime |
| 325 | tuition-payment | GET | `/tuition-payments/status/{}` | tuition-payment/api/tuitionPaymentApi.ts:18 | memory | S0 | NONE | Xác thực/sinh trắc/tài chính/realtime |
| 326 | user | GET | `/users` | user/api/userApi.ts:19 | memory | S1 | SHORT | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 327 | user | POST | `/users` | user/api/userApi.ts:30 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 328 | user | GET | `/users/{}` | user/api/userApi.ts:26 | memory | S1 | SHORT | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 329 | user | PUT | `/users/{}` | user/api/userApi.ts:34 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 330 | user | DELETE | `/users/{}` | user/api/userApi.ts:38 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 331 | user | GET | `/users/me` | user/api/userApi.ts:45 | memory | S1 | SHORT | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 332 | user | POST | `/users/me/change-password` | user/api/userApi.ts:41 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 333 | user-profile | POST | `/user-profiles` | user-profile/api/userProfileApi.ts:7 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 334 | wallet | GET | `{}/{}` | wallet/api/walletTopUpRequestApi.ts:39 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 335 | wallet | POST | `{}/{}/approve` | wallet/api/walletTopUpRequestApi.ts:66 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 336 | wallet | PUT | `{}/{}/proof` | wallet/api/walletTopUpRequestApi.ts:28 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 337 | wallet | GET | `{}/{}/proof-url` | wallet/api/walletTopUpRequestApi.ts:78 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 338 | wallet | POST | `{}/{}/reject` | wallet/api/walletTopUpRequestApi.ts:73 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 339 | wallet | POST | `{}/{}/submit` | wallet/api/walletTopUpRequestApi.ts:32 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 340 | wallet | GET | `{}/by-client-request/{}` | wallet/api/walletTopUpRequestApi.ts:44 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 341 | wallet | GET | `{}/mine` | wallet/api/walletTopUpRequestApi.ts:51 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 342 | wallet | GET | `{}/person/{}/pending` | wallet/api/walletTopUpRequestApi.ts:17 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 343 | wallet | GET | `{}/review` | wallet/api/walletTopUpRequestApi.ts:59 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 344 | wallet | GET | `/wallets` | wallet/api/walletApi.ts:17 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 345 | wallet | GET | `/wallets/{}` | wallet/api/walletApi.ts:21 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 346 | wallet | GET | `/wallets/person/{}` | wallet/api/walletApi.ts:25 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 347 | wallet | POST | `/wallets/refunds` | wallet/api/walletApi.ts:40 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 348 | wallet | POST | `/wallets/training-plan-purchases` | wallet/api/walletApi.ts:32 | memory | S0 | — | Ghi: không cache; sau thành công phải invalidate (xem doc 06) |
| 349 | wallet-transaction | GET | `/wallet-transactions` | wallet-transaction/api/walletTransactionApi.ts:12 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |
| 350 | wallet-transaction | GET | `/wallet-transactions/{}` | wallet-transaction/api/walletTransactionApi.ts:16 | memory | S1 | NONE | Nhạy cảm hoặc thay đổi nhanh; memory cache |

## Endpoint không phải literal

| Feature | Method | File:dòng |
|---|---|---|
| announcement | GET | announcement/api/announcementApi.ts:114 |
| class-session | GET | class-session/api/classSessionApi.ts:29 |
| enrollment-schedule-change-request | POST | enrollment-schedule-change-request/api/enrollmentScheduleChangeRequestApi.ts:18 |
| training-plan | GET | training-plan/api/trainingPlanApi.ts:4 |
| training-plan | POST | training-plan/api/trainingPlanApi.ts:4 |
| wallet | POST | wallet/api/walletTopUpRequestApi.ts:23 |
