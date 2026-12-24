import type { Belt, PersonStatus } from "../constants/person.constants";
import type {
  PersonBriefResponse,
  PersonResponse,
  PersonSearchItem,
  PersonSimpleResponse,
} from "../domain/person.types";

export interface PersonCreateRequest {
  fullName: string;
  gender: boolean;
  birthDate: string;
  email?: string | null;
  nationalCode?: string | null;
  faceImagePath?: string | null;
  positionId?: string | null;
  currentBelt: Belt;
  status: PersonStatus;
  startDate: string;
}

export interface PersonUpdateRequest extends PersonCreateRequest {
  personCode?: string | null;
  positionId?: string | null;
}

export interface FaceEmbeddingUpdateResponse {
  personId: string;
  dimension: number;
  model: string;
  faceImagePath: string;
  avatarUrl: string;
  updatedAt: string;
}

export interface FaceImageUrlResponse {
  url: string;
  avatarUrl?: string;
}

export interface AvatarUpdateResponse {
  personId: string;
  avatarImagePath: string;
  avatarUrl: string;
  updatedAt: string;
}

export type FaceConsentStatus =
  | "NOT_GRANTED"
  | "LEGACY_PENDING"
  | "GRANTED"
  | "WITHDRAWN";

export interface FaceConsentResponse {
  personId: string;
  status: FaceConsentStatus;
  hasFaceData: boolean;
  isMinor: boolean;
  policyVersion: string | null;
  grantedAt: string | null;
  withdrawnAt: string | null;
  grantedByRelationship: string | null;
  canGrantConsent: boolean;
  canWithdrawOrDelete: boolean;
}

export interface GrantFaceConsentRequest {
  policyVersion: string;
  accepted: boolean;
  source?: string;
}

export interface WithdrawFaceConsentRequest {
  deleteFaceData?: boolean;
}

export type {
  PersonBriefResponse,
  PersonResponse,
  PersonSearchItem,
  PersonSimpleResponse,
};

export interface PersonSearchParams {
  search?: string;
  positionId?: string;
  status?: PersonStatus;
  currentBelt?: Belt;
  gender?: boolean;
  isStudent?: boolean;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDir?: "asc" | "desc";
  sort?: string | string[];
}
