# TaekLink Mobile — Full Screen Context & Feature Opportunity Audit

Bộ tri thức để AI/đội khác phân tích tích hợp **Contextual Notification Creation** mà không phải đọc lại source. Chỉ có tài liệu — **không sửa source nghiệp vụ**.

Mở `index.html` (chạy độc lập hoặc qua static server) để xem sitemap/flow/context/opportunity map, tìm & lọc màn, hồ sơ ngữ cảnh, evidence, mockup.

| File | Nội dung |
|---|---|
| 01-executive-summary.md | Tóm tắt, phát hiện chính |
| 02-screen-inventory.md | Master Screen Inventory |
| 03-master-sitemap.svg | Sitemap |
| 04-navigation-map.svg | Screen flow (158 cạnh) |
| 05-screen-context-action-map.svg | Màn↔Entity↔Permission |
| 06-business-entity-relationships.md | Entity & phân biệt Course/Schedule/Session/Package |
| 07-role-permission-matrix.md | Vai trò/permission thực tế FE kiểm tra |
| 08-notification-opportunity-matrix.md | Ma trận cơ hội + chấm điểm (121 màn) |
| 09-notification-opportunity-map.svg (+ -as-is) | AS-IS vs TO-BE |
| 10-notification-composer-proposal.md | Shared Composer (PROPOSED) |
| 11-api-data-permission-gap-analysis.md | Gap API/dữ liệu/permission |
| 12-implementation-roadmap.md | Lộ trình |
| 13-audit-coverage.md | Phạm vi, hạn chế, blocker |
| modules/ | Hồ sơ + sơ đồ điều hướng theo module (14) |
| mockups/ | 8 SVG mockup (PROPOSED) |
| knowledge-base.json | Dữ liệu máy đọc (14 collection) |
| notification-opportunities.json | Đánh giá Notification (PROPOSED) |
| tools/ | analyze.js, build.js (tái tạo toàn bộ) |

Quy ước trạng thái: VERIFIED / INFERRED / PROPOSED / UNKNOWN. Evidence dạng `file:line` (đường dẫn từ gốc repo FE). Tham chiếu BE: `ai-receptionist-web-be-java/docs/notification-mobile-guide.md`.

**Xem**: mở index.html (sơ đồ SVG tương tác, lọc, hồ sơ màn). Không dùng Mermaid.
