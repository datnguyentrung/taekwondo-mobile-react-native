# 13 — Audit Coverage & Blockers

## Phạm vi đã rà soát

| Hạng mục | Số lượng | Cách rà soát |
|---|---|---|
| Route file (src/app) | 121 (+ 12 _layout) | Đọc toàn bộ nội dung (script + đọc tay) |
| Màn hình trong inventory | 121 | 100% route file được ánh xạ (lỗi nếu thiếu) |
| Module | 14 | |
| Navigator | 12 | _layout.tsx đọc tay |
| Navigation edge | 158 | Phân tích tĩnh router.push/replace/navigate/Redirect/href + cạnh đọc tay (sheet, push-tap, tab) |
| Action (có hồ sơ) | 298 | 13 màn phân tích sâu (VERIFIED) + còn lại tự động (INFERRED) |
| Overlay (modal/sheet/dialog/drawer/FAB) | 90 | 12 curated + 78 tự động |
| Business entity | 26 | |
| API endpoint đã trích (FE api/*.ts) | 256 | quét javaApi.* |
| Permission FE | 160 (+6 ANNOUNCEMENT_* chỉ ở BE) | |

## Mức độ chi tiết

- **Phân tích sâu có evidence từng dòng (VERIFIED)**: S-SESSION-DETAIL, S-SCHED-TIMETABLE, S-COURSE-DETAIL, S-BRANCH-DETAIL, S-BRANCH-SCHEDULES, S-COURSE-SCHEDULES, S-COURSE-ROSTER, S-PERSON-DETAIL, S-STUDENT-LIST, S-NOTIF-INBOX, S-NOTIF-ANNOUNCE, S-PLAN-DETAIL, S-SESSION-ATTEND.
- **Phân tích tự động (INFERRED)**: các màn còn lại — route, component, permission mức file, hook, overlay, nav; Business Context lấy từ mục đích + module, **chưa đọc từng dòng**. Phần Notification cho các màn này dựa vào phân loại theo họ màn (lý do ghi rõ).
- Các file component dùng chung nhiều route (Roles/Positions/Marketing?) → permission/hành động ở mức file.

## Blockers / hạn chế

1. **Không dùng Mermaid**: theo yêu cầu, sơ đồ là SVG sinh trực tiếp bởi tools/svg.js từ dữ liệu nguồn và xem qua index.html (không còn file .mmd).
2. Không chạy app thực tế/emulator; không xác minh runtime (chỉ đọc source). Không chạy BE.
3. Mapping role→permission chỉ có ở BE seed — chưa đọc → UNKNOWN.
4. Dữ liệu ANNOUNCEMENT_*/audience resolution lấy từ BE guide + 3 file service (AnnouncementAccessPolicy, AnnouncementTargetResolver, PermissionDefinition); chưa đọc AnnouncementQueryRepository.
5. Tên một số màn là suy ra từ source.
6. Số dòng evidence có thể lệch vài dòng nếu working tree đang có thay đổi chưa commit.

## Cách tái tạo

`node tools/analyze.js && node tools/build.js` (dữ liệu trung gian ghi vào thư mục tạm của hệ điều hành, không để lại trong repo).
