import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { authSessionService } from "@/features/authentication/services/authSessionService";
import type { MobileUploadFile } from "@/infrastructure/http/http.types";
import { useInfinitePageQuery } from "@/infrastructure/query/useInfinitePageQuery";

import type {
  GrantFaceConsentRequest,
  PersonCreateRequest,
  PersonSearchParams,
  PersonUpdateRequest,
  WithdrawFaceConsentRequest,
} from "../api/person.dto";
import { personApi } from "../api/personApi";
import type { UserPersonListParams } from "../api/user-person.dto";
import { userPersonApi } from "../api/userPersonApi";

export const PERSON_ADMIN_PAGE_SIZE = 200;

export const personKeys = {
  all: ["people"] as const,
  lists: () => [...personKeys.all, "list"] as const,
  list: (params?: PersonSearchParams) =>
    [...personKeys.lists(), params ?? { size: PERSON_ADMIN_PAGE_SIZE }] as const,
  details: () => [...personKeys.all, "details"] as const,
  detail: (id: string) => [...personKeys.details(), id] as const,
  faceImageUrl: (id: string) => [...personKeys.all, "face-image-url", id] as const,
  faceConsent: (id: string) => [...personKeys.all, "face-consent", id] as const,
  userPersons: (params?: UserPersonListParams) =>
    [...personKeys.all, "user-persons", params] as const,
};

export function usePeople(params?: PersonSearchParams) {
  const queryParams = params ?? { size: PERSON_ADMIN_PAGE_SIZE, sort: "fullName,asc" };
  return useQuery({
    queryKey: personKeys.list(queryParams),
    queryFn: () => personApi.list(queryParams),
  });
}

export function useStudents(params?: Omit<PersonSearchParams, "isStudent">) {
  const queryParams: PersonSearchParams = {
    isStudent: true,
    size: PERSON_ADMIN_PAGE_SIZE,
    sort: "fullName,asc",
    ...params,
  };
  return useQuery({
    queryKey: personKeys.list(queryParams),
    queryFn: () => personApi.list(queryParams),
  });
}

export function useCoaches(params?: Omit<PersonSearchParams, "isStudent">) {
  const queryParams: PersonSearchParams = {
    isStudent: false,
    size: PERSON_ADMIN_PAGE_SIZE,
    sort: "fullName,asc",
    ...params,
  };
  return useQuery({
    queryKey: personKeys.list(queryParams),
    queryFn: () => personApi.list(queryParams),
  });
}

export function useInfiniteStudents(params?: Omit<PersonSearchParams, "isStudent">) {
  const queryParams: PersonSearchParams = { isStudent: true, sort: "fullName,asc", ...params };
  return useInfinitePageQuery({
    queryKey: [...personKeys.lists(), "infinite", queryParams],
    fetchPage: ({ page, size, signal }) => personApi.list({ ...queryParams, page, size }, { signal }),
    getItemId: (person) => person.personId,
  });
}

export function useInfiniteCoaches(params?: Omit<PersonSearchParams, "isStudent">) {
  const queryParams: PersonSearchParams = { isStudent: false, sort: "fullName,asc", ...params };
  return useInfinitePageQuery({
    queryKey: [...personKeys.lists(), "infinite", queryParams],
    fetchPage: ({ page, size, signal }) => personApi.list({ ...queryParams, page, size }, { signal }),
    getItemId: (person) => person.personId,
  });
}

export function usePeopleByPosition(positionId?: string) {
  return useQuery({
    queryKey: personKeys.list({
      positionId,
      size: PERSON_ADMIN_PAGE_SIZE,
      sort: "fullName,asc",
    }),
    queryFn: () =>
      personApi.list({
        positionId,
        size: PERSON_ADMIN_PAGE_SIZE,
        sort: "fullName,asc",
      }),
    enabled: Boolean(positionId),
  });
}

export function usePerson(personId?: string) {
  return useQuery({
    queryKey: personKeys.detail(personId ?? ""),
    queryFn: () => personApi.get(personId!),
    enabled: Boolean(personId),
  });
}

export function useUserPersons(
  params?: UserPersonListParams,
  enabled = Boolean(params?.personId),
) {
  return useQuery({
    queryKey: personKeys.userPersons(params),
    queryFn: () =>
      userPersonApi.list({
        size: PERSON_ADMIN_PAGE_SIZE,
        sort: "createdAt,desc",
        ...params,
      }),
    enabled,
  });
}

export function usePersonFaceImageUrl(personId?: string) {
  return useQuery({
    queryKey: personKeys.faceImageUrl(personId ?? ""),
    queryFn: () => personApi.getFaceImageUrl(personId!),
    enabled: Boolean(personId),
  });
}

export function useCreatePerson() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: PersonCreateRequest) => personApi.create(request),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: personKeys.lists() });
    },
  });
}

export function useUpdatePerson() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      personId,
      request,
    }: {
      personId: string;
      request: PersonUpdateRequest;
    }) => personApi.update(personId, request),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: personKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: personKeys.detail(variables.personId),
      });
    },
  });
}

export function useDeletePerson() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ personId, signal }: { personId: string; signal?: AbortSignal }) => personApi.delete(personId, signal),
    onSuccess: (_data, { personId }) => {
      queryClient.invalidateQueries({ queryKey: personKeys.lists() });
      queryClient.removeQueries({ queryKey: personKeys.detail(personId) });
    },
  });
}

export function useIdentifyPerson() {
  return useMutation({
    mutationFn: ({
      file,
      personCode,
    }: {
      file?: MobileUploadFile;
      personCode?: string;
    }) => personApi.identify(file, personCode),
  });
}

export function useUpdatePersonFaceEmbedding() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      personId,
      file,
    }: {
      personId: string;
      file: MobileUploadFile;
    }) => personApi.updateFaceEmbedding(personId, file),
    onSuccess: async (data, variables) => {
      await authSessionService.persistPersonFaceImage(
        variables.personId,
        data.avatarUrl,
      );
      queryClient.setQueryData(
        personKeys.detail(variables.personId),
        (current: import("../domain/person.types").PersonResponse | undefined) =>
          current
            ? { ...current, faceImagePath: data.avatarUrl, updatedAt: data.updatedAt }
            : current,
      );
      queryClient.invalidateQueries({
        queryKey: personKeys.detail(variables.personId),
      });
      queryClient.invalidateQueries({
        queryKey: personKeys.faceImageUrl(variables.personId),
      });
    },
  });
}

export function useUpdatePersonAvatar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      personId,
      file,
    }: {
      personId: string;
      file: MobileUploadFile;
    }) => personApi.updateAvatar(personId, file),
    onSuccess: async (data, variables) => {
      await authSessionService.persistPersonFaceImage(
        variables.personId,
        data.avatarUrl,
      );
      queryClient.setQueryData(
        personKeys.detail(variables.personId),
        (current: import("../domain/person.types").PersonResponse | undefined) =>
          current
            ? { ...current, faceImagePath: data.avatarUrl, updatedAt: data.updatedAt }
            : current,
      );
      queryClient.invalidateQueries({
        queryKey: personKeys.detail(variables.personId),
      });
      queryClient.invalidateQueries({
        queryKey: personKeys.faceImageUrl(variables.personId),
      });
    },
  });
}

export function useDeletePersonAvatar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (personId: string) => personApi.deleteAvatar(personId),
    onSuccess: async (_data, personId) => {
      await authSessionService.persistPersonFaceImage(personId, null);
      queryClient.invalidateQueries({
        queryKey: personKeys.detail(personId),
      });
      queryClient.invalidateQueries({
        queryKey: personKeys.faceImageUrl(personId),
      });
    },
  });
}

export function usePersonFaceConsent(personId?: string | null) {
  return useQuery({
    queryKey: personKeys.faceConsent(personId ?? ""),
    queryFn: () => personApi.getFaceConsent(personId!),
    enabled: Boolean(personId),
  });
}

export function useGrantFaceConsent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      personId,
      request,
    }: {
      personId: string;
      request: GrantFaceConsentRequest;
    }) => personApi.grantFaceConsent(personId, request),
    onSuccess: (data, variables) => {
      queryClient.setQueryData(personKeys.faceConsent(variables.personId), data);
      queryClient.invalidateQueries({
        queryKey: personKeys.detail(variables.personId),
      });
    },
  });
}

export function useWithdrawFaceConsent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      personId,
      request,
    }: {
      personId: string;
      request?: WithdrawFaceConsentRequest;
    }) => personApi.withdrawFaceConsent(personId, request),
    onSuccess: (data, variables) => {
      queryClient.setQueryData(personKeys.faceConsent(variables.personId), data);
      queryClient.invalidateQueries({
        queryKey: personKeys.detail(variables.personId),
      });
      queryClient.invalidateQueries({
        queryKey: personKeys.faceImageUrl(variables.personId),
      });
    },
  });
}

export function useDeletePersonFaceEmbedding() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (personId: string) => personApi.deleteFaceEmbedding(personId),
    onSuccess: async (_data, personId) => {
      await authSessionService.persistPersonFaceImage(personId, null);
      queryClient.setQueryData(
        personKeys.detail(personId),
        (current: import("../domain/person.types").PersonResponse | undefined) =>
          current ? { ...current, faceImagePath: null } : current,
      );
      queryClient.invalidateQueries({
        queryKey: personKeys.detail(personId),
      });
      queryClient.invalidateQueries({
        queryKey: personKeys.faceImageUrl(personId),
      });
    },
  });
}
