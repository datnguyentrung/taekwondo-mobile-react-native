# 01 — Executive Summary

**Phạm vi**: 121 màn hình / 121 route file, 14 module, 12 navigator, 158 cạnh điều hướng, 298 action (có hồ sơ), 90 overlay, 26 business entity.

## Phát hiện chính

1. **FE đã có một phần hạ tầng Notification gửi thủ công**: màn `/admin/announcements` và nút Bullhorn trong Sheet lịch — nhưng ở mức sơ khai/stub và lệch contract với BE mới (roleCodes deprecated, clientRequestId không UUID, không targets/audiences/capabilities, gate theo chuỗi role SYSTEM_ADMIN).
2. **Nút Bullhorn "Gửi thông báo" trong SessionDetailSheet**: handler rỗng và hiện cho MỌI vai trò — rủi ro bảo mật UX; là điểm vào tự nhiên cho CLASS_SESSION.
3. **BE sẵn sàng cho P1**: capabilities/targets/preview/send/history/retry và phạm vi ASSIGNED (HLV chỉ COURSE_SCHEDULE/CLASS_SESSION/PERSON). Mâu thuẫn cần lưu ý: HLV **không** gửi được theo COURSE/BRANCH; chỉ SEND_TENANT.
4. **Thiếu dữ liệu ở FE** để tự xác định người nhận (không có danh sách học viên theo buổi/khóa/cơ sở); phải dựa /preview của BE.
5. **Course ≠ CourseSchedule ≠ ClassSchedule ≠ ClassSession ≠ TrainingPlan** — Composer phải khóa đúng loại.
6. Người nhận chạm vào thông báo ANNOUNCEMENT hiện không có deep link; chạm push không xử lý `contextPersonId`.
7. Nhiều route quản trị (/courses/[id], /branches/**, /students/**) không có RequirePermission ở route; một số hành động sửa/xóa không gate ở UI — cần BE xác minh (Q-05).

## Kết quả đánh giá Notification

Có 26 màn có nhu cầu gửi: **P1=6**, P2=7, P3=13; NOT_RECOMMENDED=95.

P1: S-SCHED-TIMETABLE (98), S-NOTIF-INBOX (89), S-NOTIF-ANNOUNCE (87), S-BRANCH-DETAIL (90), S-SESSION-DETAIL (95), S-COURSE-DETAIL (84).

## Khuyến nghị

Xây **một Shared Composer** (Bottom Sheet) nhận context từ màn nguồn, dùng API BE sẵn có; bắt đầu từ Sheet lịch + Chi tiết buổi tập, Chi tiết khóa, Chi tiết cơ sở, tab Thông báo; nâng cấp ManualAnnouncementScreen thay vì tạo song song. Chi tiết: 10-notification-composer-proposal.md, 12-implementation-roadmap.md.
