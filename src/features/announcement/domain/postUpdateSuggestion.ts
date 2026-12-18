import { DEFAULT_ANNOUNCEMENT_LIMITS } from "../api/announcement.dto";
import type { AnnouncementSelectedTarget } from "./announcement.types";

export type FieldChange = {
  label: string;
  before: string | null;
  after: string | null;
};

export type PostUpdateSuggestion = {
  /** Changes on every suggestion so a card can reset its dismissed state. */
  id: number;
  sourceScreen: string;
  /** "khóa học", "lịch học", ... used in the card copy. */
  entityLabel: string;
  target: AnnouncementSelectedTarget;
  title: string;
  body: string;
};

const EMPTY = "chưa có";

function normalize(value: string | number | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  return text === "" ? null : text;
}

/** Only fields whose value really changed. */
export function diffFields(
  fields: readonly {
    label: string;
    before: string | number | null | undefined;
    after: string | number | null | undefined;
  }[],
): FieldChange[] {
  const changes: FieldChange[] = [];
  for (const field of fields) {
    const before = normalize(field.before);
    const after = normalize(field.after);
    if (before !== after) changes.push({ label: field.label, before, after });
  }
  return changes;
}

function clip(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, Math.max(0, max - 1))}…`;
}

let counter = 0;

/**
 * Builds the prefilled draft for a post-update suggestion. Returns `null` when
 * nothing changed (no card). The draft is only a starting point: it is never
 * sent automatically.
 */
export function buildPostUpdateSuggestion(input: {
  sourceScreen: string;
  entityLabel: string;
  entityName: string;
  target: AnnouncementSelectedTarget;
  changes: readonly FieldChange[];
}): PostUpdateSuggestion | null {
  if (input.changes.length === 0) return null;
  const lines = input.changes.map(
    (change) =>
      `- ${change.label}: ${change.before ?? EMPTY} → ${change.after ?? EMPTY}`,
  );
  const name = input.entityName.trim();
  const title = clip(
    name
      ? `Cập nhật ${input.entityLabel} ${name}`
      : `Cập nhật ${input.entityLabel}`,
    DEFAULT_ANNOUNCEMENT_LIMITS.maxTitleLength,
  );
  const body = clip(
    `${name ? `${input.entityLabel[0].toUpperCase()}${input.entityLabel.slice(1)} ${name}` : "Thông tin"} vừa được cập nhật:\n${lines.join("\n")}`,
    DEFAULT_ANNOUNCEMENT_LIMITS.maxBodyLength,
  );
  counter += 1;
  return {
    id: counter,
    sourceScreen: input.sourceScreen,
    entityLabel: input.entityLabel,
    target: input.target,
    title,
    body,
  };
}
