import { create } from "zustand";

import type { AnnouncementPreviewResponse, AnnouncementSendResponse, AnnouncementTargetType } from "../api/announcement.dto";
import type {
  AnnouncementComposerContext,
  AnnouncementDraft,
  AnnouncementSelectedTarget,
} from "../domain/announcement.types";
import type { ClassifiedAnnouncementError } from "../domain/announcementErrors";
import { buildDraftSlot } from "../services/announcementDraftStorage";
import { targetKey } from "../domain/announcementTargets";

export type ComposerPreviewState = {
  response: AnnouncementPreviewResponse;
  /** Fingerprint of the draft this preview was computed for. */
  fingerprint: string;
  receivedAt: number;
};

export type ComposerRequestId = {
  id: string;
  fingerprint: string;
};

export type ComposerBusy = "idle" | "previewing" | "sending" | "recovering";

/**
 * One live composer session (sheet or full screen). Held in memory only;
 * durable state (draft text, pending request id) goes to keyValueStorage via
 * `announcementDraftStorage`. The preview token lives here only.
 */
export type ComposerSession = {
  sessionId: number;
  slot: string;
  context: AnnouncementComposerContext;
  draft: AnnouncementDraft;
  /** Type whose picker is currently open / chip highlighted. */
  activeTargetType: AnnouncementTargetType | null;
  preview: ComposerPreviewState | null;
  request: ComposerRequestId | null;
  /** Idempotency id of a scheduled create; never shares `request` (preview-bound). */
  scheduleRequest: ComposerRequestId | null;
  confirmChecked: boolean;
  sheetVisible: boolean;
  hydrated: boolean;
  /** Bumped on every draft edit; lets async results detect they are stale. */
  draftVersion: number;
  showErrors: boolean;
  busy: ComposerBusy;
  cooldownUntil: number | null;
  error: (ClassifiedAnnouncementError & { at: number }) | null;
  /** Set once the announcement has been created (or recovered). */
  result: AnnouncementSendResponse | null;
};

type ComposerState = {
  session: ComposerSession | null;
  start: (context: AnnouncementComposerContext) => void;
  patch: (patch: Partial<ComposerSession>) => void;
  patchDraft: (patch: Partial<AnnouncementDraft>) => void;
  end: () => void;
};

let sessionCounter = 0;

export function emptyDraft(
  context: AnnouncementComposerContext,
): AnnouncementDraft {
  return {
    targets: [...(context.initialTargets ?? [])],
    audiences: [],
    audiencesTouched: false,
    title: context.initialTitle ?? "",
    body: context.initialBody ?? "",
    urgent: false,
    templateId: null,
  };
}

export function lockedTargetKeys(
  context: AnnouncementComposerContext,
): string[] {
  return context.lockTargets
    ? (context.initialTargets ?? []).map(targetKey)
    : [];
}

export const useAnnouncementComposerStore = create<ComposerState>()(
  (set) => ({
    session: null,
    start: (context) => {
      sessionCounter += 1;
      const draft = emptyDraft(context);
      const first: AnnouncementSelectedTarget | undefined = draft.targets[0];
      set({
        session: {
          sessionId: sessionCounter,
          slot: buildDraftSlot(context.sourceScreen, lockedTargetKeys(context)),
          context,
          draft,
          activeTargetType: first?.type ?? null,
          preview: null,
          request: null,
          scheduleRequest: null,
          confirmChecked: false,
          sheetVisible: context.mode === "CONTEXTUAL",
          hydrated: false,
          draftVersion: 0,
          showErrors: false,
          busy: "idle",
          cooldownUntil: null,
          error: null,
          result: null,
        },
      });
    },
    patch: (patch) =>
      set((state) =>
        state.session ? { session: { ...state.session, ...patch } } : state,
      ),
    patchDraft: (patch) =>
      set((state) =>
        state.session
          ? {
              session: {
                ...state.session,
                draft: { ...state.session.draft, ...patch },
                draftVersion: state.session.draftVersion + 1,
              },
            }
          : state,
      ),
    end: () => set({ session: null }),
  }),
);
