import type { AnnouncementErrorCode } from "./backend-error-code.constants";

/**
 * Vietnamese copy for manual-announcement error codes. Kept in shared/domain so
 * the generic HTTP error mapper can resolve it without importing a feature.
 */
export const ANNOUNCEMENT_ERROR_MESSAGES: Readonly<
  Record<AnnouncementErrorCode, string>
> = {
  ANNOUNCEMENT_INVALID_CONTENT:
    "Tiêu đề hoặc nội dung thông báo không hợp lệ. Vui lòng kiểm tra lại.",
  ANNOUNCEMENT_INVALID_TARGET:
    "Phạm vi gửi không hợp lệ. Vui lòng chọn lại phạm vi.",
  ANNOUNCEMENT_INVALID_AUDIENCE:
    "Nhóm người nhận không hợp lệ cho phạm vi đã chọn.",
  ANNOUNCEMENT_TARGET_LIMIT_EXCEEDED:
    "Bạn đã chọn quá số lượng phạm vi cho phép trong một lần gửi.",
  ANNOUNCEMENT_URGENT_ACCESS_DENIED:
    "Bạn không có quyền gửi thông báo khẩn.",
  ANNOUNCEMENT_ACCESS_DENIED:
    "Bạn không có quyền gửi hoặc xem thông báo cho phạm vi này.",
  ANNOUNCEMENT_TARGET_NOT_FOUND:
    "Không tìm thấy phạm vi đã chọn. Có thể dữ liệu đã bị thay đổi.",
  ANNOUNCEMENT_NOT_FOUND: "Không tìm thấy thông báo.",
  ANNOUNCEMENT_IDEMPOTENCY_CONFLICT:
    "Yêu cầu gửi này đã được dùng cho nội dung khác. Vui lòng xem trước và gửi lại.",
  ANNOUNCEMENT_RETRY_NOT_ALLOWED:
    "Hiện không có thông báo push thất bại nào có thể gửi lại.",
  ANNOUNCEMENT_NO_RECIPIENTS:
    "Không có người nhận phù hợp với phạm vi và nhóm đã chọn.",
  ANNOUNCEMENT_RATE_LIMIT_EXCEEDED:
    "Bạn gửi thông báo quá nhanh. Vui lòng chờ một lát rồi thử lại.",
  ANNOUNCEMENT_PREVIEW_CHANGED:
    "Danh sách người nhận đã thay đổi. Vui lòng xem trước lại.",
  ANNOUNCEMENT_PREVIEW_EXPIRED:
    "Bản xem trước đã hết hạn. Vui lòng xem trước lại.",
  ANNOUNCEMENT_PREVIEW_INVALID:
    "Bản xem trước không còn hợp lệ. Vui lòng xem trước lại.",
  ANNOUNCEMENT_PREVIEW_REQUIRED:
    "Cần xem trước người nhận trước khi gửi thông báo.",
  ANNOUNCEMENT_REVOKED: "Thông báo đã được thu hồi.",
  ANNOUNCEMENT_REMIND_COOLDOWN:
    "Chưa thể nhắc lại lúc này. Vui lòng chờ hết thời gian chờ giữa hai lần nhắc.",
  ANNOUNCEMENT_REMIND_LIMIT_REACHED:
    "Thông báo này đã đạt số lần nhắc tối đa.",
  ANNOUNCEMENT_REMIND_NOTHING_TO_SEND:
    "Không có người chưa đọc nào để nhắc lúc này.",
  ANNOUNCEMENT_SCHEDULE_INVALID_TIME:
    "Thời gian hẹn giờ không hợp lệ. Chọn sau hiện tại ít nhất vài phút và trong vòng 30 ngày.",
  ANNOUNCEMENT_SCHEDULED_NOT_FOUND: "Không tìm thấy thông báo hẹn giờ.",
  ANNOUNCEMENT_SCHEDULE_NOT_EDITABLE:
    "Thông báo hẹn giờ này không còn chỉnh sửa hoặc hủy được (đã được xử lý).",
  ANNOUNCEMENT_SCHEDULE_DISABLED: "Tính năng hẹn giờ gửi hiện đang tắt.",
};

export function getAnnouncementErrorMessage(
  code: string | null | undefined,
): string | null {
  if (!code) return null;
  return (
    (ANNOUNCEMENT_ERROR_MESSAGES as Record<string, string | undefined>)[code] ??
    null
  );
}
