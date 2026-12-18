# 12 — Implementation Roadmap (PROPOSED)

Thứ tự đề xuất để AI/đội khác lập kế hoạch E2E. Không triển khai trong audit này.

## Giai đoạn 0 — Làm sạch hiện trạng (FE + BE)
- Đồng bộ permission ANNOUNCEMENT_* vào `permissions.ts`, cập nhật sync test.
- Sửa `ManualAnnouncementScreen`: UUID clientRequestId; bỏ roleCodes; chuyển sang targets/audiences; thêm bước xác nhận.
- Gate nút Bullhorn ở SessionDetailSheet theo capabilities (hoặc ẩn tới khi Composer sẵn sàng).
- Xác minh BE: Q-01/Q-02/Q-03 (audience resolution, mapping role→permission).

## Giai đoạn 1 — Foundation
- Client + hook: capabilities, targets, preview, send; cache capabilities theo phiên.
- Shared Composer (BottomSheetWindow) + context contract; Target Picker.
- Mở rộng notificationNavigationRegistry cho ANNOUNCEMENT + xử lý contextPersonId.

## Giai đoạn 2 — P1 entry points
1. S-SCHED-TIMETABLE (sheet Bullhorn) + S-SESSION-DETAIL (CLASS_SESSION)
2. S-COURSE-DETAIL (COURSE/COURSE_SCHEDULE)
3. S-BRANCH-DETAIL (BRANCH, mẫu tạm đóng)
4. S-NOTIF-INBOX header action (toàn trung tâm/picker); thay entry SYSTEM_ADMIN

## Giai đoạn 3 — Lịch sử & vận hành
- Màn Lịch sử/Chi tiết announcement (GET /, /{id}, /recipients), retry (ANNOUNCEMENT_RETRY).

## Giai đoạn 4 — P2/P3
- S-COURSE-SCHEDULES, S-BRANCH-SCHEDULES, S-PLAN-DETAIL, S-PERSON-DETAIL; multi-select cho S-STUDENT-LIST / S-COURSE-ROSTER; S-COACH-LIST.

## Kiểm thử E2E gợi ý
- Ma trận vai trò × target (HLV phân công / HLV không phân công / quản lý / học viên) → capabilities, preview, send.
- Tenant isolation; idempotency (retry mạng); 429; target bị xóa; push → deep link (kể cả khác context).

## Phụ thuộc
- BE: không cần API mới cho P1 theo guide; cần xác minh các câu hỏi Q-01…Q-03. Có thể cần BE trả courseScheduleId trong SessionResponse (Q-14) và payload deep link cho announcement.
