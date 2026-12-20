import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { invalidateEntity } from '@/infrastructure/query/invalidateEntity';
import { useCachedQuery } from '@/infrastructure/query/persistedQuery';
import { useQueryPersistence } from '@/features/authentication/hooks/useQueryPersistence';
import * as Crypto from "expo-crypto";
import { useCallback, useMemo, useRef } from "react";

import { useInfinitePageQuery } from "@/infrastructure/query/useInfinitePageQuery";
import { useQueryCacheScope } from "@/features/authentication/hooks/useQueryCacheScope";

import type {
  AnnouncementHistoryItem,
  AnnouncementHistoryParams,
  AnnouncementRecipientItem,
  AnnouncementRecipientParams,
  AnnouncementRequest,
  AnnouncementTargetListParams,
  AnnouncementTargetOption,
  AnnouncementTargetRef,
  ScheduleAnnouncementRequest,
  ScheduledAnnouncement,
  ScheduledAnnouncementStatus,
} from "../api/announcement.dto";
import { announcementApi } from "../api/announcementApi";
import { classifyAnnouncementError } from "../domain/announcementErrors";
import { isPublishInProgress } from "../domain/announcementFormat";
import { targetKey } from "../domain/announcementTargets";

const ANONYMOUS_SCOPE = "anonymous";
export const ANNOUNCEMENT_POLL_INTERVAL_MS = 4000;
const TARGET_PAGE_SIZE = 20;
const HISTORY_PAGE_SIZE = 20;
const RECIPIENT_PAGE_SIZE = 30;

/** Every key is scoped by tenant/user/person/permission signature. */
export const announcementKeys = {
  all: (scope: string) => ["announcement", scope] as const,
  capabilities: (scope: string, target?: AnnouncementTargetRef) =>
    [...announcementKeys.all(scope), "capabilities", target ? targetKey(target) : "global"] as const,
  validate: (scope: string, refsKey: string) =>
    [...announcementKeys.all(scope), "validate", refsKey] as const,
  targets: (scope: string, params: AnnouncementTargetListParams) =>
    [...announcementKeys.all(scope), "targets", params] as const,
  histories: (scope: string) => [...announcementKeys.all(scope), "history"] as const,
  history: (scope: string, params: AnnouncementHistoryParams) =>
    [...announcementKeys.histories(scope), params] as const,
  details: (scope: string) => [...announcementKeys.all(scope), "detail"] as const,
  detail: (scope: string, announcementId: string) =>
    [...announcementKeys.details(scope), announcementId] as const,
  recipients: (
    scope: string,
    announcementId: string,
    params: AnnouncementRecipientParams,
  ) => [...announcementKeys.all(scope), "recipients", announcementId, params] as const,
};

function useScope() {
  const { scopeKey } = useQueryCacheScope();
  return { scope: scopeKey ?? ANONYMOUS_SCOPE, ready: Boolean(scopeKey) };
}

export function useAnnouncementCapabilities(
  target?: AnnouncementTargetRef,
  enabled = true,
) {
  const { scope, ready } = useScope();
  return useQuery({
    queryKey: announcementKeys.capabilities(scope, target),
    queryFn: ({ signal }) => announcementApi.getCapabilities(target, signal),
    enabled: enabled && ready,
    staleTime: 60_000,
  });
}

/** Batched validation of every selected target (one request, no N+1). */
export function useValidateAnnouncementTargets(
  targets: readonly AnnouncementTargetRef[],
  enabled = true,
) {
  const { scope, ready } = useScope();
  const refsKey = useMemo(
    () => targets.map(targetKey).sort().join("|"),
    [targets],
  );
  return useQuery({
    queryKey: announcementKeys.validate(scope, refsKey),
    queryFn: ({ signal }) => announcementApi.validateTargets(targets, signal),
    enabled: enabled && ready && targets.length > 0,
    staleTime: 30_000,
  });
}

const targetOptionId = (item: AnnouncementTargetOption) =>
  `${item.type}:${item.id ?? ""}`;

export function useAnnouncementTargetOptions(
  params: AnnouncementTargetListParams,
  enabled: boolean,
) {
  const { scope, ready } = useScope();
  const queryKey = useMemo(
    () => announcementKeys.targets(scope, params),
    [scope, params],
  );
  const fetchPage = useCallback(
    ({
      page,
      size,
      signal,
    }: {
      page: number;
      size: number;
      signal: AbortSignal;
    }) => announcementApi.listTargets({ ...params, page, size }, signal),
    [params],
  );
  return useInfinitePageQuery<AnnouncementTargetOption>({
    queryKey,
    fetchPage,
    getItemId: targetOptionId,
    enabled: enabled && ready,
    pageSize: TARGET_PAGE_SIZE,
    staleTime: 30_000,
  });
}

export function usePreviewAnnouncement() {
  return useMutation({
    mutationFn: (request: Omit<AnnouncementRequest, "previewToken">) =>
      announcementApi.preview(request),
  });
}

export function useSendAnnouncement() {
  const queryClient = useQueryClient();
  const { scope } = useScope();
  return useMutation({
    mutationFn: (request: AnnouncementRequest) => announcementApi.send(request),
    onSuccess: () => {
      void invalidateEntity(queryClient, announcementKeys.histories(scope));
    },
  });
}

/** Resolves the outcome of a send whose response was lost. */
export function useAnnouncementRequestLookup() {
  return useMutation({
    mutationFn: (clientRequestId: string) =>
      announcementApi.getRequest(clientRequestId),
  });
}

const historyItemId = (item: AnnouncementHistoryItem) => item.announcementId;

export function useAnnouncementHistory(
  filters: AnnouncementHistoryParams,
  enabled = true,
) {
  const { scope, ready } = useScope();
  const queryKey = useMemo(
    () => announcementKeys.history(scope, filters),
    [scope, filters],
  );
  const fetchPage = useCallback(
    ({
      page,
      size,
      signal,
    }: {
      page: number;
      size: number;
      signal: AbortSignal;
    }) => announcementApi.listHistory({ ...filters, page, size }, signal),
    [filters],
  );
  return useInfinitePageQuery<AnnouncementHistoryItem>({
    persistence: useQueryPersistence('SHORT', 'person'),
    queryKey,
    fetchPage,
    getItemId: historyItemId,
    enabled: enabled && ready,
    pageSize: HISTORY_PAGE_SIZE,
    staleTime: 30_000,
  });
}

export function useAnnouncementDetail(
  announcementId: string | undefined,
  options: { pollingEnabled?: boolean } = {},
) {
  const { scope, ready } = useScope();
  const pollingEnabled = options.pollingEnabled ?? true;
  return useCachedQuery({
    persistence: useQueryPersistence('SHORT', 'person'),
    queryKey: announcementKeys.detail(scope, announcementId ?? ""),
    queryFn: ({ signal }) =>
      announcementApi.getDetail(announcementId as string, signal),
    enabled: ready && Boolean(announcementId),
    staleTime: 10_000,
    // Poll only while the push pipeline is working and the screen is
    // focused + foregrounded; stop on any terminal status.
    refetchInterval: (query) =>
      pollingEnabled && isPublishInProgress(query.state.data?.status)
        ? ANNOUNCEMENT_POLL_INTERVAL_MS
        : false,
  });
}

const recipientItemId = (item: AnnouncementRecipientItem) => item.recipientId;

export function useAnnouncementRecipients(
  announcementId: string | undefined,
  filters: AnnouncementRecipientParams,
) {
  const { scope, ready } = useScope();
  const queryKey = useMemo(
    () => announcementKeys.recipients(scope, announcementId ?? "", filters),
    [scope, announcementId, filters],
  );
  const fetchPage = useCallback(
    ({
      page,
      size,
      signal,
    }: {
      page: number;
      size: number;
      signal: AbortSignal;
    }) =>
      announcementApi.listRecipients(
        announcementId as string,
        { ...filters, page, size },
        signal,
      ),
    [announcementId, filters],
  );
  return useInfinitePageQuery<AnnouncementRecipientItem>({
    queryKey,
    fetchPage,
    getItemId: recipientItemId,
    enabled: ready && Boolean(announcementId),
    pageSize: RECIPIENT_PAGE_SIZE,
    staleTime: 15_000,
  });
}

export function useRetryAnnouncementPush(announcementId: string | undefined) {
  const queryClient = useQueryClient();
  const { scope } = useScope();
  return useMutation({
    mutationFn: () => announcementApi.retry(announcementId as string),
    onSuccess: () => {
      void invalidateEntity(queryClient, announcementKeys.details(scope));
      void invalidateEntity(queryClient, announcementKeys.histories(scope));
      void queryClient.invalidateQueries({
        queryKey: [...announcementKeys.all(scope), "recipients"],
      });
    },
  });
}

// ---- Phase 5: revoke / remind-unread / scheduled ---------------------------

export function useRevokeAnnouncement(announcementId: string | undefined) {
  const queryClient = useQueryClient();
  const { scope } = useScope();
  return useMutation({
    mutationFn: (reason: string) =>
      announcementApi.revoke(announcementId as string, reason),
    onSuccess: () => {
      void invalidateEntity(queryClient, announcementKeys.details(scope));
      void invalidateEntity(queryClient, announcementKeys.histories(scope));
      // Inbox rows of this announcement are hidden/410 now: refresh the inbox + badge.
      void invalidateEntity(queryClient, ["notifications"]);
    },
  });
}

/**
 * Remind unread accounts. One clientRequestId per user-intended reminder: it
 * is kept when the outcome is unknown (timeout) so the retry is idempotent,
 * and renewed after any definitive server answer.
 */
export function useRemindUnreadAnnouncement(announcementId: string | undefined) {
  const queryClient = useQueryClient();
  const { scope } = useScope();
  const pendingId = useRef<string | null>(null);
  return useMutation({
    mutationFn: () => {
      const clientRequestId = pendingId.current ?? Crypto.randomUUID();
      pendingId.current = clientRequestId;
      return announcementApi.remindUnread(announcementId as string, {
        clientRequestId,
        channel: "PUSH",
      });
    },
    onSuccess: () => {
      pendingId.current = null;
    },
    onError: (error) => {
      if (classifyAnnouncementError(error).action !== "UNKNOWN_OUTCOME") {
        pendingId.current = null;
      }
    },
    onSettled: () => {
      // cooldown / count / unread are server state: always re-read the detail.
      void invalidateEntity(queryClient, announcementKeys.details(scope));
    },
  });
}

const scheduledItemId = (item: ScheduledAnnouncement) => item.scheduleId;
const SCHEDULED_PAGE_SIZE = 20;

export const scheduledKeys = {
  all: (scope: string) => [...announcementKeys.all(scope), "scheduled"] as const,
  list: (scope: string, status?: ScheduledAnnouncementStatus) =>
    [...scheduledKeys.all(scope), "list", status ?? "all"] as const,
  detail: (scope: string, id: string) =>
    [...scheduledKeys.all(scope), "detail", id] as const,
};

export function useScheduledAnnouncements(
  status: ScheduledAnnouncementStatus | undefined,
  enabled = true,
) {
  const { scope, ready } = useScope();
  const queryKey = useMemo(() => scheduledKeys.list(scope, status), [scope, status]);
  const fetchPage = useCallback(
    ({ page, size, signal }: { page: number; size: number; signal: AbortSignal }) =>
      announcementApi.listScheduled({ status, page, size }, signal),
    [status],
  );
  return useInfinitePageQuery<ScheduledAnnouncement>({
    persistence: useQueryPersistence('SHORT', 'person'),
    queryKey,
    fetchPage,
    getItemId: scheduledItemId,
    enabled: enabled && ready,
    pageSize: SCHEDULED_PAGE_SIZE,
    staleTime: 15_000,
  });
}

export function useScheduledAnnouncement(scheduleId: string | undefined) {
  const { scope, ready } = useScope();
  return useCachedQuery({
    persistence: useQueryPersistence('SHORT', 'person'),
    queryKey: scheduledKeys.detail(scope, scheduleId ?? ""),
    queryFn: ({ signal }) => announcementApi.getScheduled(scheduleId as string, signal),
    enabled: ready && Boolean(scheduleId),
    staleTime: 10_000,
  });
}

function useInvalidateScheduled() {
  const queryClient = useQueryClient();
  const { scope } = useScope();
  return useCallback(
    () => void invalidateEntity(queryClient, scheduledKeys.all(scope)),
    [queryClient, scope],
  );
}

export function useCreateScheduledAnnouncement() {
  const invalidate = useInvalidateScheduled();
  return useMutation({
    mutationFn: (request: ScheduleAnnouncementRequest) =>
      announcementApi.createScheduled(request),
    onSuccess: invalidate,
  });
}

export function useUpdateScheduledAnnouncement(scheduleId: string | undefined) {
  const invalidate = useInvalidateScheduled();
  return useMutation({
    mutationFn: (request: ScheduleAnnouncementRequest) =>
      announcementApi.updateScheduled(scheduleId as string, request),
    onSettled: invalidate,
  });
}

export function useCancelScheduledAnnouncement() {
  const invalidate = useInvalidateScheduled();
  return useMutation({
    mutationFn: (scheduleId: string) => announcementApi.cancelScheduled(scheduleId),
    onSettled: invalidate,
  });
}

export function useDeleteScheduledAnnouncement() {
  const invalidate = useInvalidateScheduled();
  return useMutation({
    mutationFn: (scheduleId: string) => announcementApi.deleteScheduled(scheduleId),
    onSettled: invalidate,
  });
}
