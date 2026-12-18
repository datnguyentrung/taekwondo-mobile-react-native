import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { classSessionApi } from "../api/classSessionApi";
import type { SessionCreateRequest } from "../api/class-session.dto";
import { CLASS_SESSION_CALENDAR_QUERY_KEY } from "../hooks/useClassSessionCalendarQuery";

export const classSessionKeys = {
  all: ["class-sessions"] as const,
  detail: (classSessionId?: string) =>
    [...classSessionKeys.all, "detail", classSessionId ?? ""] as const,
};

export function useClassSessionDetail(classSessionId?: string) {
  return useQuery({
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
      void queryClient.invalidateQueries({ queryKey: ["class-sessions"] });
    },
  });
}

export function useCancelClassSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (classSessionId: string) => classSessionApi.cancel(classSessionId),
    onSuccess: (_data, classSessionId) => {
      void queryClient.invalidateQueries({ queryKey: ["class-session-detail", classSessionId] });
      void queryClient.invalidateQueries({ queryKey: ["class-sessions"] });
    },
  });
}

export function useDeleteClassSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (classSessionId: string) => classSessionApi.remove(classSessionId),
    onSuccess: (_data, classSessionId) => {
      queryClient.removeQueries({ queryKey: classSessionKeys.detail(classSessionId) });
      void queryClient.invalidateQueries({ queryKey: [CLASS_SESSION_CALENDAR_QUERY_KEY] });
    },
  });
}
