import { useQueryClient } from "@tanstack/react-query";
import * as Crypto from "expo-crypto";
import { useNetworkState } from "expo-network";
import { useCallback, useEffect, useMemo, useState } from "react";

import { useQueryCacheScope } from "@/features/authentication/hooks/useQueryCacheScope";

import {
  DEFAULT_ANNOUNCEMENT_LIMITS,
  type AnnouncementRequestableAudience,
  type AnnouncementSendResponse,
  type AnnouncementTargetOption,
  type AnnouncementTargetType,
  type ScheduledAnnouncement,
} from "../api/announcement.dto";
import type {
  AnnouncementComposerContext,
  AnnouncementSelectedTarget,
} from "../domain/announcement.types";
import {
  effectiveAudiences,
  isDirectOnly,
  resolveAllowedAudiences,
} from "../domain/announcementAudience";
import {
  classifyAnnouncementError,
  type ClassifiedAnnouncementError,
} from "../domain/announcementErrors";
import {
  applyTemplate,
  buildTemplateVariables,
  getTemplate,
} from "../domain/announcementTemplates";
import {
  hasTenantTarget,
  optionToSelectedTarget,
  resolveSelectableTargetTypes,
  targetKey,
  toTargetRefs,
  toggleTarget,
} from "../domain/announcementTargets";
import {
  buildRequestFingerprint,
  confirmationText,
  getConfirmationReasons,
  hasErrors,
  isPreviewExpired,
  validateDraft,
} from "../domain/announcementValidation";
import {
  announcementKeys,
  useAnnouncementCapabilities,
  useAnnouncementRequestLookup,
  useCreateScheduledAnnouncement,
  usePreviewAnnouncement,
  useSendAnnouncement,
  useValidateAnnouncementTargets,
} from "../queries/announcementQueries";
import {
  announcementDraftStorage,
  type AnnouncementStorageScope,
} from "../services/announcementDraftStorage";
import {
  emptyDraft,
  useAnnouncementComposerStore,
  type ComposerSession,
} from "../store/announcementComposer.store";

const PERSIST_DEBOUNCE_MS = 600;
const EMPTY_TARGETS: readonly AnnouncementSelectedTarget[] = [];

const TENANT_TARGET: AnnouncementSelectedTarget = {
  type: "TENANT",
  id: null,
  displayName: "Toàn trung tâm",
};

function getSession(): ComposerSession | null {
  return useAnnouncementComposerStore.getState().session;
}

function patch(next: Partial<ComposerSession>) {
  useAnnouncementComposerStore.getState().patch(next);
}

function fail(error: ClassifiedAnnouncementError) {
  patch({ error: { ...error, at: Date.now() } });
}

function localError(
  message: string,
  action: ClassifiedAnnouncementError["action"] = "NONE",
): ClassifiedAnnouncementError {
  return { code: null, status: null, message, action };
}

export type UseAnnouncementComposerOptions = {
  /** Start a GLOBAL session when none is active (direct route entry). */
  ensureGlobalSession?: boolean;
};

/**
 * Single source of composer behaviour for the global screen, the contextual
 * sheet and the confirm screen. State lives in `useAnnouncementComposerStore`
 * so the sheet can continue in full screen without losing anything.
 */
export function useAnnouncementComposer(
  options: UseAnnouncementComposerOptions = {},
) {
  const session = useAnnouncementComposerStore((state) => state.session);
  const startSession = useAnnouncementComposerStore((state) => state.start);
  const endSession = useAnnouncementComposerStore((state) => state.end);
  const patchDraft = useAnnouncementComposerStore((state) => state.patchDraft);

  const queryClient = useQueryClient();
  const cacheScope = useQueryCacheScope();
  const network = useNetworkState();
  const isOnline =
    network.isConnected !== false && network.isInternetReachable !== false;

  const previewMutation = usePreviewAnnouncement();
  const sendMutation = useSendAnnouncement();
  const scheduleMutation = useCreateScheduledAnnouncement();
  const lookupMutation = useAnnouncementRequestLookup();

  const hasSession = session !== null;
  const ensureGlobalSession = options.ensureGlobalSession ?? false;

  useEffect(() => {
    if (ensureGlobalSession && !getSession()) {
      startSession({ sourceScreen: "direct", mode: "GLOBAL" });
    }
  }, [ensureGlobalSession, hasSession, startSession]);

  // ---- server capabilities + batched target validation -------------------
  const capabilitiesQuery = useAnnouncementCapabilities(undefined, hasSession);
  const capabilities = capabilitiesQuery.data;
  const limits = capabilities?.limits ?? DEFAULT_ANNOUNCEMENT_LIMITS;

  const targets = session?.draft.targets ?? EMPTY_TARGETS;
  const targetRefs = useMemo(() => toTargetRefs(targets), [targets]);
  const validateQuery = useValidateAnnouncementTargets(
    targetRefs,
    hasSession && isOnline,
  );
  const validation = validateQuery.data;

  const deniedTargets = useMemo(
    () => (validation?.targets ?? []).filter((item) => !item.allowed || !item.canSend),
    [validation],
  );

  const canSendUrgent =
    Boolean(capabilities?.canSendUrgent) &&
    (validation ? validation.canSendUrgent : true);

  const allowedAudiences = useMemo(
    () =>
      resolveAllowedAudiences({
        capabilityAudiences: capabilities?.allowedAudienceTypes,
        validatedAudiences: validation?.allowedAudiences,
        targets,
      }),
    [capabilities?.allowedAudienceTypes, validation?.allowedAudiences, targets],
  );
  const directOnly = isDirectOnly(targets);
  const audiences = useMemo(
    () =>
      effectiveAudiences(
        session?.draft.audiences ?? [],
        session?.draft.audiencesTouched ?? false,
        allowedAudiences,
      ),
    [session?.draft.audiences, session?.draft.audiencesTouched, allowedAudiences],
  );

  const title = session?.draft.title ?? "";
  const body = session?.draft.body ?? "";
  const urgent = Boolean(session?.draft.urgent) && canSendUrgent;

  const requestDraft = useMemo(
    () => ({ title, body, targets, audiences, urgent }),
    [title, body, targets, audiences, urgent],
  );
  const fingerprint = useMemo(
    () => buildRequestFingerprint(requestDraft),
    [requestDraft],
  );

  const errors = useMemo(() => {
    const result = validateDraft(requestDraft, {
      limits,
      canSendUrgent,
      audiencesRequired: !directOnly,
    });
    if (deniedTargets.length > 0 && !result.targets) {
      result.targets = `Bạn không có quyền gửi tới: ${deniedTargets
        .map((item) => item.displayName ?? item.type)
        .join(", ")}.`;
    }
    if (
      !directOnly &&
      targets.length > 0 &&
      allowedAudiences.length === 0 &&
      validation &&
      !result.audiences
    ) {
      result.audiences = "Không có nhóm người nhận khả dụng cho phạm vi này.";
    }
    return result;
  }, [
    requestDraft,
    limits,
    canSendUrgent,
    directOnly,
    deniedTargets,
    targets.length,
    allowedAudiences.length,
    validation,
  ]);

  // ---- preview (invalidated by ANY edit via fingerprint) ------------------
  const previewState = session?.preview ?? null;
  const currentPreview =
    previewState && previewState.fingerprint === fingerprint ? previewState : null;

  // Drop the stored preview (and its token) as soon as the draft diverges.
  useEffect(() => {
    if (previewState && previewState.fingerprint !== fingerprint) {
      patch({ preview: null, confirmChecked: false });
    }
  }, [previewState, fingerprint]);

  const confirmationReasons = useMemo(
    () =>
      getConfirmationReasons({
        targets,
        urgent,
        preview: currentPreview?.response ?? null,
      }),
    [targets, urgent, currentPreview],
  );

  // ---- cooldown (429) -----------------------------------------------------
  const cooldownUntil = session?.cooldownUntil ?? null;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!cooldownUntil) return;
    const timer = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= cooldownUntil) {
        clearInterval(timer);
        patch({ cooldownUntil: null });
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownUntil]);
  const cooldownSeconds = cooldownUntil
    ? Math.max(0, Math.ceil((cooldownUntil - now) / 1000))
    : 0;

  // ---- local persistence (draft + pending request, scoped, no tokens) -----
  const storageScope = useMemo<AnnouncementStorageScope | null>(
    () =>
      cacheScope.tenantId && cacheScope.userId
        ? {
            tenantId: cacheScope.tenantId,
            userId: cacheScope.userId,
            personId: cacheScope.personId,
          }
        : null,
    [cacheScope.tenantId, cacheScope.userId, cacheScope.personId],
  );

  const sessionId = session?.sessionId ?? null;
  const hydrated = session?.hydrated ?? false;
  const slot = session?.slot ?? "";

  useEffect(() => {
    if (sessionId === null || hydrated || !storageScope) return;
    // Mark first so concurrent consumers of the store do not hydrate twice.
    const current = getSession();
    if (!current || current.hydrated) return;
    patch({ hydrated: true });
    const owner = sessionId;
    void (async () => {
      try {
        const [storedDraft, storedPending] = await Promise.all([
          announcementDraftStorage.readDraft(storageScope, slot),
          announcementDraftStorage.readPending(storageScope, slot),
        ]);
        const live = getSession();
        if (!live || live.sessionId !== owner) return;

        if (storedDraft) {
          const ctx = live.context;
          const hasInitialText = Boolean(ctx.initialTitle || ctx.initialBody);
          const hasInitialTargets = (ctx.initialTargets?.length ?? 0) > 0;
          const untouched = live.draftVersion === 0;
          if (untouched) {
            patchDraft({
              title: hasInitialText ? live.draft.title : storedDraft.title,
              body: hasInitialText ? live.draft.body : storedDraft.body,
              urgent: storedDraft.urgent,
              audiences: storedDraft.audiences,
              audiencesTouched: storedDraft.audiencesTouched,
              templateId: storedDraft.templateId,
              targets:
                ctx.lockTargets || hasInitialTargets
                  ? live.draft.targets
                  : storedDraft.targets,
            });
            // Restoring is not a user edit: keep version at 0.
            patch({
              draftVersion: 0,
              activeTargetType:
                (ctx.lockTargets || hasInitialTargets
                  ? live.draft.targets
                  : storedDraft.targets)[0]?.type ?? live.activeTargetType,
            });
          }
        }
        if (storedPending) {
          patch({
            request: {
              id: storedPending.clientRequestId,
              fingerprint: storedPending.fingerprint,
            },
          });
          // A previous send may have reached the server before the app died.
          try {
            const found = await lookupMutation.mutateAsync(
              storedPending.clientRequestId,
            );
            const after = getSession();
            if (after && after.sessionId === owner) {
              patch({
                result: {
                  announcementId: found.announcementId,
                  notificationId: found.notificationId,
                  status: found.status,
                  recipientCount: found.recipientCount,
                  uniqueAccountCount: found.uniqueAccountCount,
                  pushEligibleAccountCount: 0,
                  publishedAt: null,
                  idempotentReplay: true,
                  queued: true,
                },
              });
              await announcementDraftStorage.clearPending(storageScope, slot);
              await announcementDraftStorage.clearDraft(storageScope, slot);
            }
          } catch {
            // 404 => never created; any other failure => keep pending id.
          }
        }
      } catch {
        // Storage is best effort; the composer works without it.
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, hydrated, storageScope, slot]);

  const draftVersion = session?.draftVersion ?? 0;
  const hasResult = Boolean(session?.result);
  const lockedTargets = Boolean(session?.context.lockTargets);
  useEffect(() => {
    if (sessionId === null || !hydrated || hasResult || !storageScope) return;
    const timer = setTimeout(() => {
      const live = getSession();
      if (!live || live.sessionId !== sessionId || live.result) return;
      const { draft } = live;
      const empty =
        !draft.title.trim() &&
        !draft.body.trim() &&
        (lockedTargets || draft.targets.length === 0);
      if (empty) {
        void announcementDraftStorage.clearDraft(storageScope, slot);
        return;
      }
      void announcementDraftStorage.writeDraft(storageScope, slot, {
        targets: draft.targets,
        audiences: draft.audiences,
        audiencesTouched: draft.audiencesTouched,
        title: draft.title,
        body: draft.body,
        urgent: draft.urgent,
        templateId: draft.templateId,
      });
    }, PERSIST_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [sessionId, hydrated, hasResult, storageScope, slot, draftVersion, lockedTargets]);

  // ---- editing actions ------------------------------------------------------
  const setTitle = useCallback(
    (value: string) =>
      patchDraft({ title: value.slice(0, limits.maxTitleLength) }),
    [limits.maxTitleLength, patchDraft],
  );
  const setBody = useCallback(
    (value: string) => patchDraft({ body: value.slice(0, limits.maxBodyLength) }),
    [limits.maxBodyLength, patchDraft],
  );
  const setUrgent = useCallback(
    (value: boolean) => patchDraft({ urgent: value }),
    [patchDraft],
  );
  const toggleAudience = useCallback(
    (audience: AnnouncementRequestableAudience) => {
      const next = audiences.includes(audience)
        ? audiences.filter((item) => item !== audience)
        : [...audiences, audience];
      patchDraft({ audiences: next, audiencesTouched: true });
    },
    [audiences, patchDraft],
  );

  /** Chip tap. TENANT selects directly; other types open that type's picker. */
  const selectTargetType = useCallback(
    (type: AnnouncementTargetType) => {
      const live = getSession();
      if (!live || live.context.lockTargets) return;
      if (type === "TENANT") {
        patchDraft({ targets: [TENANT_TARGET] });
        patch({ activeTargetType: "TENANT" });
        return;
      }
      const keep = live.draft.targets.filter((item) => item.type === type);
      patchDraft({ targets: keep });
      patch({ activeTargetType: type });
    },
    [patchDraft],
  );

  const toggleTargetSelection = useCallback(
    (candidate: AnnouncementSelectedTarget): "LIMIT_EXCEEDED" | null => {
      const live = getSession();
      if (!live || live.context.lockTargets) return null;
      const result = toggleTarget(live.draft.targets, candidate, limits.maxTargets);
      if (result.rejected) return result.rejected;
      patchDraft({ targets: result.targets });
      patch({ activeTargetType: result.targets[0]?.type ?? live.activeTargetType });
      return null;
    },
    [limits.maxTargets, patchDraft],
  );

  const toggleTargetOption = useCallback(
    (option: AnnouncementTargetOption) =>
      toggleTargetSelection(optionToSelectedTarget(option)),
    [toggleTargetSelection],
  );

  const removeTarget = useCallback(
    (target: Pick<AnnouncementSelectedTarget, "type" | "id">) => {
      const live = getSession();
      if (!live || live.context.lockTargets) return;
      patchDraft({
        targets: live.draft.targets.filter(
          (item) => targetKey(item) !== targetKey(target),
        ),
      });
    },
    [patchDraft],
  );

  const applyTemplateById = useCallback(
    (templateId: string) => {
      const live = getSession();
      const template = getTemplate(templateId);
      if (!live || !template) return null;
      const applied = applyTemplate(
        template,
        buildTemplateVariables(live.draft.targets),
      );
      patchDraft({
        title: applied.title.slice(0, limits.maxTitleLength),
        body: applied.body.slice(0, limits.maxBodyLength),
        templateId,
      });
      return applied;
    },
    [limits.maxBodyLength, limits.maxTitleLength, patchDraft],
  );

  const setConfirmChecked = useCallback(
    (value: boolean) => patch({ confirmChecked: value }),
    [],
  );

  // ---- request id (idempotency) ---------------------------------------------
  const ensureRequestId = useCallback((fp: string): string => {
    const live = getSession();
    if (live?.request && live.request.fingerprint === fp) return live.request.id;
    const id = Crypto.randomUUID();
    patch({ request: { id, fingerprint: fp } });
    return id;
  }, []);

  // Separate slot: scheduling must never overwrite the id bound to the preview token.
  const ensureScheduleRequestId = useCallback((fp: string): string => {
    const live = getSession();
    if (live?.scheduleRequest && live.scheduleRequest.fingerprint === fp) {
      return live.scheduleRequest.id;
    }
    const id = Crypto.randomUUID();
    patch({ scheduleRequest: { id, fingerprint: fp } });
    return id;
  }, []);

  const handleFailure = useCallback(
    (error: unknown, fallback: string): ClassifiedAnnouncementError => {
      const classified = classifyAnnouncementError(error, fallback);
      fail(classified);
      switch (classified.action) {
        case "REFETCH_CAPABILITIES":
          void queryClient.invalidateQueries({
            queryKey: announcementKeys.capabilities(cacheScope.scopeKey ?? "anonymous"),
          });
          void queryClient.invalidateQueries({
            queryKey: [...announcementKeys.all(cacheScope.scopeKey ?? "anonymous"), "validate"],
          });
          break;
        case "REPREVIEW":
          patch({ preview: null, confirmChecked: false });
          break;
        case "REGENERATE_REQUEST_ID":
          patch({ request: null, preview: null });
          break;
        case "WAIT":
          patch({
            cooldownUntil:
              Date.now() + (classified.retryAfterSeconds ?? 30) * 1000,
          });
          break;
        default:
          break;
      }
      return classified;
    },
    [cacheScope.scopeKey, queryClient],
  );

  const guard = useCallback(
    (kind: "preview" | "send"): ComposerSession | null => {
      const live = getSession();
      if (!live || live.result) return null;
      if (live.busy !== "idle") return null; // blocks double submit
      if (!isOnline) {
        fail(
          localError(
            kind === "preview"
              ? "Không có kết nối mạng. Bản nháp vẫn được lưu trên máy, hãy thử lại khi có mạng."
              : "Không có kết nối mạng. Không thể gửi thông báo lúc này.",
          ),
        );
        return null;
      }
      if (live.cooldownUntil && live.cooldownUntil > Date.now()) return null;
      return live;
    },
    [isOnline],
  );

  // ---- preview ---------------------------------------------------------------
  const preview = useCallback(async (): Promise<boolean> => {
    patch({ showErrors: true });
    if (hasErrors(errors)) return false;
    const live = guard("preview");
    if (!live) return false;
    const version = live.draftVersion;
    patch({ busy: "previewing", error: null });
    try {
      const response = await previewMutation.mutateAsync({
        title: title.trim(),
        body: body.trim(),
        urgent,
        targets: targetRefs,
        audiences,
        clientRequestId: ensureRequestId(fingerprint),
      });
      const after = getSession();
      if (!after || after.sessionId !== live.sessionId) return false;
      if (after.draftVersion !== version) {
        // Edited while waiting: this preview no longer matches the draft.
        patch({ busy: "idle" });
        return false;
      }
      patch({
        busy: "idle",
        confirmChecked: false,
        preview: { response, fingerprint, receivedAt: Date.now() },
      });
      if (!response.canSend) {
        fail(
          localError(
            response.warnings?.[0] ??
              "Không có người nhận phù hợp với phạm vi và nhóm đã chọn.",
          ),
        );
        return false;
      }
      return true;
    } catch (error) {
      patch({ busy: "idle" });
      handleFailure(error, "Không thể xem trước người nhận.");
      return false;
    }
  }, [
    audiences,
    body,
    ensureRequestId,
    errors,
    fingerprint,
    guard,
    handleFailure,
    previewMutation,
    targetRefs,
    title,
    urgent,
  ]);

  // ---- send ------------------------------------------------------------------
  const finalize = useCallback(
    async (result: AnnouncementSendResponse) => {
      const live = getSession();
      patch({
        busy: "idle",
        result,
        preview: null,
        confirmChecked: false,
        error: null,
      });
      if (storageScope && live) {
        await Promise.allSettled([
          announcementDraftStorage.clearDraft(storageScope, live.slot),
          announcementDraftStorage.clearPending(storageScope, live.slot),
        ]);
      }
    },
    [storageScope],
  );

  const send = useCallback(async (): Promise<AnnouncementSendResponse | null> => {
    const live = guard("send");
    if (!live) return null;
    const active = live.preview;
    if (!active || active.fingerprint !== fingerprint || !active.response.canSend) {
      fail(
        localError(
          "Cần xem trước người nhận trước khi gửi.",
          "REPREVIEW",
        ),
      );
      patch({ preview: null });
      return null;
    }
    if (isPreviewExpired(active.response, active.receivedAt, Date.now())) {
      fail(
        localError("Bản xem trước đã hết hạn. Vui lòng xem trước lại.", "REPREVIEW"),
      );
      patch({ preview: null, confirmChecked: false });
      return null;
    }
    if (confirmationReasons.length > 0 && !live.confirmChecked) {
      fail(localError(confirmationText(confirmationReasons)));
      return null;
    }

    patch({ busy: "sending", error: null });
    const clientRequestId = ensureRequestId(fingerprint);
    if (storageScope) {
      await announcementDraftStorage
        .writePending(storageScope, live.slot, {
          clientRequestId,
          fingerprint,
          createdAt: Date.now(),
        })
        .catch(() => undefined);
    }

    try {
      const result = await sendMutation.mutateAsync({
        title: title.trim(),
        body: body.trim(),
        urgent,
        targets: targetRefs,
        audiences,
        clientRequestId,
        previewToken: active.response.previewToken ?? null,
      });
      await finalize(result);
      return result;
    } catch (error) {
      const classified = classifyAnnouncementError(
        error,
        "Không thể gửi thông báo.",
      );
      if (classified.action !== "UNKNOWN_OUTCOME") {
        patch({ busy: "idle" });
        handleFailure(error, "Không thể gửi thông báo.");
        return null;
      }
      // Timeout / lost response: the send may have succeeded. Ask the server
      // for the outcome of THIS clientRequestId before ever resending.
      patch({ busy: "recovering" });
      try {
        const found = await lookupMutation.mutateAsync(clientRequestId);
        const recovered: AnnouncementSendResponse = {
          announcementId: found.announcementId,
          notificationId: found.notificationId,
          status: found.status,
          recipientCount: found.recipientCount,
          uniqueAccountCount: found.uniqueAccountCount,
          pushEligibleAccountCount: 0,
          publishedAt: null,
          idempotentReplay: true,
          queued: true,
        };
        await finalize(recovered);
        return recovered;
      } catch (lookupError) {
        patch({ busy: "idle" });
        const lookup = classifyAnnouncementError(lookupError);
        fail(
          lookup.status === 404
            ? localError(
                "Chưa gửi được thông báo (máy chủ không phản hồi). Bạn có thể bấm gửi lại, hệ thống sẽ không tạo trùng.",
              )
            : localError(
                "Chưa xác nhận được kết quả gửi. Vui lòng kiểm tra mục \"Đã gửi\" trước khi gửi lại; yêu cầu hiện tại được giữ để tránh gửi trùng.",
                "UNKNOWN_OUTCOME",
              ),
        );
        return null;
      }
    }
  }, [
    audiences,
    body,
    confirmationReasons,
    ensureRequestId,
    finalize,
    fingerprint,
    guard,
    handleFailure,
    lookupMutation,
    sendMutation,
    storageScope,
    targetRefs,
    title,
    urgent,
  ]);

  /**
   * Scheduled send (needs capabilities.canSchedule). Reuses the preview step;
   * the clientRequestId is kept per (content, time) so a timeout retry is idempotent.
   */
  const schedule = useCallback(
    async (scheduledAt: string): Promise<ScheduledAnnouncement | null> => {
      const live = guard("send");
      if (!live) return null;
      const active = live.preview;
      if (!active || active.fingerprint !== fingerprint || !active.response.canSend) {
        fail(localError("Cần xem trước người nhận trước khi hẹn giờ.", "REPREVIEW"));
        patch({ preview: null });
        return null;
      }
      if (confirmationReasons.length > 0 && !live.confirmChecked) {
        fail(localError(confirmationText(confirmationReasons)));
        return null;
      }
      patch({ busy: "sending", error: null });
      const clientRequestId = ensureScheduleRequestId(
        `${fingerprint}|${scheduledAt}`,
      );
      try {
        const created = await scheduleMutation.mutateAsync({
          title: title.trim(),
          body: body.trim(),
          urgent,
          targets: targetRefs,
          audiences,
          scheduledAt,
          clientRequestId,
        });
        patch({ busy: "idle", preview: null, confirmChecked: false, error: null });
        if (storageScope) {
          await Promise.allSettled([
            announcementDraftStorage.clearDraft(storageScope, live.slot),
            announcementDraftStorage.clearPending(storageScope, live.slot),
          ]);
        }
        return created;
      } catch (error) {
        patch({ busy: "idle" });
        handleFailure(error, "Không thể hẹn giờ gửi thông báo.");
        return null;
      }
    },
    [
      audiences,
      body,
      confirmationReasons,
      ensureScheduleRequestId,
      fingerprint,
      guard,
      handleFailure,
      scheduleMutation,
      storageScope,
      targetRefs,
      title,
      urgent,
    ],
  );

  // ---- lifecycle ---------------------------------------------------------------
  const dismissError = useCallback(() => patch({ error: null }), []);
  const closeSheet = useCallback(() => patch({ sheetVisible: false }), []);
  const continueInFullScreen = useCallback(() => {
    const live = getSession();
    if (!live) return;
    patch({
      sheetVisible: false,
      context: { ...live.context, mode: "GLOBAL" },
    });
  }, []);
  const reset = useCallback(() => endSession(), [endSession]);
  /** Close without sending: persist the draft immediately, then end the session. */
  const dismiss = useCallback(async () => {
    const live = getSession();
    if (live && storageScope && !live.result && live.hydrated) {
      const { draft } = live;
      const empty =
        !draft.title.trim() &&
        !draft.body.trim() &&
        (live.context.lockTargets || draft.targets.length === 0);
      if (!empty) {
        await announcementDraftStorage
          .writeDraft(storageScope, live.slot, {
            targets: draft.targets,
            audiences: draft.audiences,
            audiencesTouched: draft.audiencesTouched,
            title: draft.title,
            body: draft.body,
            urgent: draft.urgent,
            templateId: draft.templateId,
          })
          .catch(() => undefined);
      }
    }
    endSession();
  }, [endSession, storageScope]);
  const clearDraft = useCallback(async () => {
    const live = getSession();
    if (!live) return;
    const context: AnnouncementComposerContext = live.context;
    patch({
      draft: emptyDraft(
        context.lockTargets ? context : { ...context, initialTargets: [] },
      ),
      preview: null,
      request: null,
      scheduleRequest: null,
      confirmChecked: false,
      error: null,
      showErrors: false,
      draftVersion: live.draftVersion + 1,
    });
    if (storageScope) {
      await Promise.allSettled([
        announcementDraftStorage.clearDraft(storageScope, live.slot),
        announcementDraftStorage.clearPending(storageScope, live.slot),
      ]);
    }
  }, [storageScope]);

  const selectableTargetTypes = useMemo(
    () =>
      resolveSelectableTargetTypes(
        capabilities?.allowedTargetTypes ?? [],
        session?.context.allowedTargetTypes,
      ),
    [capabilities?.allowedTargetTypes, session?.context.allowedTargetTypes],
  );

  const busy = session?.busy ?? "idle";

  return {
    hasSession,
    session,
    context: session?.context ?? null,
    mode: session?.context.mode ?? null,
    isSheetVisible: session?.sheetVisible ?? false,
    locked: lockedTargets,

    capabilities,
    capabilitiesLoading: capabilitiesQuery.isLoading,
    capabilitiesError: capabilitiesQuery.isError,
    refetchCapabilities: capabilitiesQuery.refetch,
    limits,
    canSend: Boolean(capabilities?.canSend) && deniedTargets.length === 0,
    canSchedule: Boolean(capabilities?.canSchedule) && deniedTargets.length === 0,
    canSendUrgent,
    isValidating: validateQuery.isFetching,
    deniedTargets,

    selectableTargetTypes,
    activeTargetType: session?.activeTargetType ?? null,
    hasTenantTarget: hasTenantTarget(targets),

    draft: {
      targets,
      audiences,
      title,
      body,
      urgent,
      templateId: session?.draft.templateId ?? null,
    },
    allowedAudiences,
    showAudienceSelector: !directOnly && targets.length > 0,
    errors,
    showErrors: session?.showErrors ?? false,
    isValid: !hasErrors(errors),
    fingerprint,

    preview: currentPreview?.response ?? null,
    isPreviewCurrent: currentPreview !== null,
    confirmationReasons,
    confirmationText: confirmationText(confirmationReasons),
    confirmChecked: session?.confirmChecked ?? false,

    isOnline,
    isPreviewing: busy === "previewing",
    isSending: busy === "sending" || busy === "recovering",
    isRecovering: busy === "recovering",
    cooldownSeconds,
    error: session?.error ?? null,
    result: session?.result ?? null,

    actions: {
      setTitle,
      setBody,
      setUrgent,
      toggleAudience,
      selectTargetType,
      toggleTargetOption,
      toggleTargetSelection,
      removeTarget,
      applyTemplate: applyTemplateById,
      setConfirmChecked,
      preview,
      send,
      schedule,
      dismissError,
      closeSheet,
      continueInFullScreen,
      clearDraft,
      reset,
      dismiss,
    },
  };
}

export type AnnouncementComposer = ReturnType<typeof useAnnouncementComposer>;
