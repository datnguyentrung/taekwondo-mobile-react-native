import type { AnnouncementPreviewResponse } from "../api/announcement.dto";

/**
 * Human-readable warnings derived from preview counts (no hard-coded demo
 * numbers) followed by any server supplied warnings.
 */
export function buildPreviewWarnings(
  preview: Pick<AnnouncementPreviewResponse, "missingAccountStudentCount">,
): string[] {
  if (preview.missingAccountStudentCount > 0) {
    return [
      `${preview.missingAccountStudentCount} học viên chưa có tài khoản nhận thông báo.`,
    ];
  }
  return [];
}
