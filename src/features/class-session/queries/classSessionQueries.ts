import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { invalidateEntity, removeEntity } from '@/infrastructure/query/invalidateEntity';
import { useCachedQuery } from '@/infrastructure/query/persistedQuery';
import { useQueryPersistence } from '@/features/authentication/hooks/useQueryPersistence';

import { classSessionApi } from "../api/classSessionApi";
import type { SessionCreateRequest } from "../api/class-session.dto";
import { CLASS_SESSION_CALENDAR_QUERY_KEY } from "../hooks/useClassSessionCalendarQuery";

export const classSessionKeys = {
  all: ["class-sessions"] as const,
  detail: (classSessionId?: string) =>
    [...classSessionKeys.all, "detail", classSessionId ?? ""] as const,
};

export function useClassSessionDetail(classSessionId?: string) {
  return useCachedQuery({
    persistence: useQueryPersistence('SHORT', 'person'),
    queryKey: classSessionKeys.detail(classSessionId),
    queryFn: () => classSessionApi.get(classSessionId as string),
    enabled: Boolean(classSessionId),
    staleTime: 30_000,
  });
}

export function useSessionCreationContext(courseId?: string, sessionDate?: string) {
  return useQuery({
    queryKey: ["class-session-creation-context", courseId ?? "", sessionDate ?? ""],
    queryFn: () => classSessionApi.getCreationContext(courseId as string, sessionDate),
    enabled: Boolean(courseId),
    staleTime: 15_000,
  });
}

export function useEligibleCoaches(courseId?: string, search?: string, enabled = true) {
  return useQuery({
    queryKey: ["class-session-eligible-coaches", courseId ?? "", search ?? ""],
    queryFn: () =>
      classSessionApi.getEligibleCoaches(courseId as string, {
        search: search?.trim() || undefined,
        page: 0,
        size: 50,
      }),
    enabled: Boolean(courseId) && enabled,
    staleTime: 30_000,
  });
}

export function useCreateClassSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: SessionCreateRequest) => classSessionApi.create(request),
    onSuccess: () => {
      void invalidateEntity(queryClient, ["class-sessions"]);
    },
  });
}

export function useCancelClassSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (classSessionId: string) => classSessionApi.cancel(classSessionId),
    onSuccess: (_data, classSessionId) => {
      void invalidateEntity(queryClient, ["class-session-detail", classSessionId]);
      void invalidateEntity(queryClient, ["class-sessions"]);
    },
  });
}

export function useDeleteClassSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (classSessionId: string) => classSessionApi.remove(classSessionId),
    onSuccess: (_data, classSessionId) => {
      void removeEntity(queryClient, classSessionKeys.detail(classSessionId));
      void invalidateEntity(queryClient, [CLASS_SESSION_CALENDAR_QUERY_KEY]);
    },
  });
}
