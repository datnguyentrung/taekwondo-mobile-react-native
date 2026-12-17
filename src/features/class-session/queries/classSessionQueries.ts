import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { classSessionApi } from "../api/classSessionApi";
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
