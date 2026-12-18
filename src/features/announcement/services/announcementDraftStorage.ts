import { keyValueStorage } from "@/infrastructure/storage/keyValueStorage";

import type { AnnouncementRequestableAudience } from "../api/announcement.dto";
import type { AnnouncementSelectedTarget } from "../domain/announcement.types";

const DRAFT_PREFIX = "announcement.draft.v1";
const PENDING_PREFIX = "announcement.pending.v1";

export const DRAFT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
export const PENDING_MAX_AGE_MS = 24 * 60 * 60 * 1000;

/** Owner of persisted data. All three must match on read. */
export type AnnouncementStorageScope = {
  tenantId: string;
  userId: string;
  personId: string | null;
};

export type StoredAnnouncementDraft = {
  targets: AnnouncementSelectedTarget[];
  audiences: AnnouncementRequestableAudience[];
  audiencesTouched: boolean;
  title: string;
  body: string;
  urgent: boolean;
  templateId: string | null;
};

type DraftEnvelope = AnnouncementStorageScope & {
  v: 1;
  savedAt: number;
  draft: StoredAnnouncementDraft;
};

/** In-flight send; never contains a preview token. */
export type StoredPendingAnnouncementRequest = {
  clientRequestId: string;
  fingerprint: string;
  createdAt: number;
  announcementId?: string;
};

type PendingEnvelope = AnnouncementStorageScope & {
  v: 1;
  request: StoredPendingAnnouncementRequest;
};

function scopeSegment(scope: AnnouncementStorageScope): string {
  return `${scope.tenantId}:${scope.userId}:${scope.personId ?? "none"}`;
}

function draftKey(scope: AnnouncementStorageScope, slot: string): string {
  return `${DRAFT_PREFIX}:${scopeSegment(scope)}:${slot}`;
}

function pendingKey(scope: AnnouncementStorageScope, slot: string): string {
  return `${PENDING_PREFIX}:${scopeSegment(scope)}:${slot}`;
}

function sameScope(
  value: AnnouncementStorageScope,
  scope: AnnouncementStorageScope,
): boolean {
  return (
    value.tenantId === scope.tenantId &&
    value.userId === scope.userId &&
    (value.personId ?? null) === (scope.personId ?? null)
  );
}

/**
 * Slot identifies which composer a draft belongs to: the single global
 * composer, or one contextual composer (source screen + locked targets).
 */
export function buildDraftSlot(
  sourceScreen: string,
  lockedTargetKeys: readonly string[],
): string {
  if (lockedTargetKeys.length === 0) return "global";
  return `ctx:${sourceScreen}:${[...lockedTargetKeys].sort().join("|")}`;
}

async function readEnvelope<T extends AnnouncementStorageScope>(
  key: string,
  scope: AnnouncementStorageScope,
  isFresh: (value: T) => boolean,
): Promise<T | null> {
  const raw = await keyValueStorage.get(key);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as T & { v?: number };
    if (parsed.v !== 1 || !sameScope(parsed, scope) || !isFresh(parsed)) {
      await keyValueStorage.remove(key);
      return null;
    }
    return parsed;
  } catch {
    await keyValueStorage.remove(key);
    return null;
  }
}

export const announcementDraftStorage = {
  async readDraft(
    scope: AnnouncementStorageScope,
    slot: string,
    now: number = Date.now(),
  ): Promise<StoredAnnouncementDraft | null> {
    const envelope = await readEnvelope<DraftEnvelope>(
      draftKey(scope, slot),
      scope,
      (value) => now - value.savedAt <= DRAFT_MAX_AGE_MS,
    );
    return envelope?.draft ?? null;
  },

  writeDraft(
    scope: AnnouncementStorageScope,
    slot: string,
    draft: StoredAnnouncementDraft,
    now: number = Date.now(),
  ): Promise<void> {
    const envelope: DraftEnvelope = {
      v: 1,
      tenantId: scope.tenantId,
      userId: scope.userId,
      personId: scope.personId,
      savedAt: now,
      draft,
    };
    return keyValueStorage.set(draftKey(scope, slot), JSON.stringify(envelope));
  },

  clearDraft(scope: AnnouncementStorageScope, slot: string): Promise<void> {
    return keyValueStorage.remove(draftKey(scope, slot));
  },

  async readPending(
    scope: AnnouncementStorageScope,
    slot: string,
    now: number = Date.now(),
  ): Promise<StoredPendingAnnouncementRequest | null> {
    const envelope = await readEnvelope<PendingEnvelope>(
      pendingKey(scope, slot),
      scope,
      (value) => now - value.request.createdAt <= PENDING_MAX_AGE_MS,
    );
    return envelope?.request ?? null;
  },

  writePending(
    scope: AnnouncementStorageScope,
    slot: string,
    request: StoredPendingAnnouncementRequest,
  ): Promise<void> {
    const envelope: PendingEnvelope = {
      v: 1,
      tenantId: scope.tenantId,
      userId: scope.userId,
      personId: scope.personId,
      request: {
        clientRequestId: request.clientRequestId,
        fingerprint: request.fingerprint,
        createdAt: request.createdAt,
        announcementId: request.announcementId,
      },
    };
    return keyValueStorage.set(pendingKey(scope, slot), JSON.stringify(envelope));
  },

  clearPending(scope: AnnouncementStorageScope, slot: string): Promise<void> {
    return keyValueStorage.remove(pendingKey(scope, slot));
  },
};
