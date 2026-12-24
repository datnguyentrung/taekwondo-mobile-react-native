import { javaApi } from '@/infrastructure/http/httpClient';
import type { MobileUploadFile } from '@/infrastructure/http/http.types';
import { createFileMultipartFormData } from '@/infrastructure/http/multipart';
import type { PageResponse } from '@/infrastructure/http/pagination.types';

import type {
  AvatarUpdateResponse,
  FaceConsentResponse,
  FaceEmbeddingUpdateResponse,
  FaceImageUrlResponse,
  GrantFaceConsentRequest,
  PersonCreateRequest,
  PersonResponse,
  PersonSimpleResponse,
  PersonSearchItem,
  PersonSearchParams,
  PersonUpdateRequest,
  WithdrawFaceConsentRequest,
} from './person.dto';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const personApi = {
  async list(params?: PersonSearchParams, options?: { signal?: AbortSignal }): Promise<PageResponse<PersonSimpleResponse>> {
    const response = await javaApi.get<PageResponse<PersonSimpleResponse>>('/persons', { params, signal: options?.signal });
    return response.data;
  },
  async search(params?: PersonSearchParams): Promise<PageResponse<PersonSearchItem>> {
    const response = await javaApi.get<PageResponse<PersonSearchItem>>('/persons', { params });
    return response.data;
  },
  async get(personIdOrCode: string): Promise<PersonResponse> {
    if (UUID_REGEX.test(personIdOrCode)) {
      const response = await javaApi.get<PersonResponse>(
        `/persons/${personIdOrCode}`,
      );
      return response.data;
    }
    return this.getByCode(personIdOrCode);
  },
  async getByCode(personCode: string): Promise<PersonResponse> {
    const response = await javaApi.get<PersonResponse>(
      `/persons/by-code/${encodeURIComponent(personCode)}`,
    );
    return response.data;
  },
  async create(request: PersonCreateRequest): Promise<PersonResponse> {
    const response = await javaApi.post<PersonResponse>('/persons', request);
    return response.data;
  },
  async update(personId: string, request: PersonUpdateRequest): Promise<PersonResponse> {
    const response = await javaApi.put<PersonResponse>(`/persons/${personId}`, request);
    return response.data;
  },
  async delete(personId: string, signal?: AbortSignal): Promise<void> {
    await javaApi.delete(`/persons/${personId}`, { signal });
  },
  async remove(personId: string, signal?: AbortSignal): Promise<void> {
    return this.delete(personId, signal);
  },
  async identify(file?: MobileUploadFile, personCode?: string): Promise<PersonResponse> {
    const response = await javaApi.post<PersonResponse>(
      '/persons/identify',
      createFileMultipartFormData(file),
      { params: personCode ? { personCode } : undefined },
    );
    return response.data;
  },
  async updateAvatar(personId: string, file: MobileUploadFile): Promise<AvatarUpdateResponse> {
    const response = await javaApi.put<AvatarUpdateResponse>(
      `/persons/${personId}/avatar`,
      createFileMultipartFormData(file),
    );
    return response.data;
  },
  async deleteAvatar(personId: string): Promise<void> {
    await javaApi.delete(`/persons/${personId}/avatar`);
  },
  async getFaceConsent(personId: string): Promise<FaceConsentResponse> {
    const response = await javaApi.get<FaceConsentResponse>(
      `/persons/${personId}/face-consent`,
    );
    return response.data;
  },
  async grantFaceConsent(
    personId: string,
    request: GrantFaceConsentRequest,
  ): Promise<FaceConsentResponse> {
    const response = await javaApi.post<FaceConsentResponse>(
      `/persons/${personId}/face-consent`,
      request,
    );
    return response.data;
  },
  async withdrawFaceConsent(
    personId: string,
    request?: WithdrawFaceConsentRequest,
  ): Promise<FaceConsentResponse> {
    const response = await javaApi.post<FaceConsentResponse>(
      `/persons/${personId}/face-consent/withdraw`,
      request ?? { deleteFaceData: true },
    );
    return response.data;
  },
  async updateFaceEmbedding(personId: string, file: MobileUploadFile): Promise<FaceEmbeddingUpdateResponse> {
    const response = await javaApi.patch<FaceEmbeddingUpdateResponse>(
      `/persons/${personId}/face-embedding`,
      createFileMultipartFormData(file),
    );
    return response.data;
  },
  async getFaceImageUrl(personId: string): Promise<FaceImageUrlResponse> {
    const response = await javaApi.get<FaceImageUrlResponse>(`/persons/${personId}/face-image-url`);
    return response.data;
  },
  async deleteFaceEmbedding(personId: string): Promise<void> {
    await javaApi.delete(`/persons/${personId}/face-embedding`);
  },
};
