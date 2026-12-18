import type { AnnouncementPreviewResponse } from "../api/announcement.dto";

/**
 * Human-readable warnings derived from preview counts (no hard-coded demo
 * numbers) followed by any server supplied warnings.
 */
export function buildPreviewWarnings(
  preview: Pick<
    AnnouncementPreviewResponse,
    | "uniqueAccountCount"
    | "pushEligibleAccountCount"
    | "missingAccountStudentCount"
    | "warnings"
  >,
): string[] {
  const warnings: string[] = [];
  const notPushEligible = Math.max(
    0,
    preview.uniqueAccountCount - preview.pushEligibleAccountCount,
  );
  if (notPushEligible > 0) {
    warnings.push(
      `${notPushEligible} tài khoản không đủ điều kiện push. Vẫn có thể nhận thông báo trong app.`,
    );
  }
  if (preview.missingAccountStudentCount > 0) {
    warnings.push(
      `${preview.missingAccountStudentCount} học viên chưa có tài khoản nhận thông báo.`,
    );
  }
  for (const warning of preview.warnings ?? []) {
    if (warning && !warnings.includes(warning)) warnings.push(warning);
  }
  return warnings;
}
