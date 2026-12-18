import {
  REQUESTABLE_AUDIENCES,
  type AnnouncementAudienceType,
  type AnnouncementRequestableAudience,
} from "../api/announcement.dto";
import type { AnnouncementSelectedTarget } from "./announcement.types";

export const AUDIENCE_LABELS: Readonly<
  Record<AnnouncementRequestableAudience, string>
> = {
  STUDENT: "Học viên",
  GUARDIAN: "Phụ huynh",
  STAFF: "Nhân sự",
};

function toRequestable(
  audiences: readonly AnnouncementAudienceType[] | null | undefined,
): AnnouncementRequestableAudience[] {
  if (!audiences) return [];
  return REQUESTABLE_AUDIENCES.filter((item) => audiences.includes(item));
}

/** USER / ROLE targets are delivered directly; the audience selector is hidden. */
export function isDirectOnly(
  targets: readonly Pick<AnnouncementSelectedTarget, "type">[],
): boolean {
  return (
    targets.length > 0 &&
    targets.every((target) => target.type === "USER" || target.type === "ROLE")
  );
}

/**
 * Audience chips offered to the user: intersection of capabilities and the
 * batched `targets/validate` answer. Before validation arrives (or when
 * offline) only the capability list is known.
 */
export function resolveAllowedAudiences(input: {
  capabilityAudiences: readonly AnnouncementAudienceType[] | null | undefined;
  validatedAudiences?: readonly AnnouncementAudienceType[] | null;
  targets: readonly Pick<AnnouncementSelectedTarget, "type">[];
}): AnnouncementRequestableAudience[] {
  if (isDirectOnly(input.targets)) return [];
  let allowed = toRequestable(input.capabilityAudiences);
  if (input.validatedAudiences) {
    const validated = toRequestable(input.validatedAudiences);
    allowed = allowed.filter((item) => validated.includes(item));
  }
  if (input.targets.some((target) => target.type === "PERSON")) {
    // A PERSON target only reaches the student and their guardians.
    allowed = allowed.filter((item) => item !== "STAFF");
  }
  return allowed;
}

/** Defaults when the user has not touched the chips: students + guardians. */
export function defaultAudiences(
  allowed: readonly AnnouncementRequestableAudience[],
): AnnouncementRequestableAudience[] {
  const preferred = allowed.filter((item) => item !== "STAFF");
  return preferred.length > 0 ? preferred : allowed.slice(0, 1);
}

/** Selected audiences clipped to what is currently allowed. */
export function effectiveAudiences(
  selected: readonly AnnouncementRequestableAudience[],
  touched: boolean,
  allowed: readonly AnnouncementRequestableAudience[],
): AnnouncementRequestableAudience[] {
  if (allowed.length === 0) return [];
  if (!touched) return defaultAudiences(allowed);
  return allowed.filter((item) => selected.includes(item));
}
