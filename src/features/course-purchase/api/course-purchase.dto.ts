import type { PersonResponse, PersonSimpleResponse } from '@/features/person/api/person.dto';

export interface CoursePurchaseCreateRequest {
  studentPersonId: string;
  trainingPlanId: string;
  debitTransactionId: string;
}

export type CoursePurchaseUpdateRequest = CoursePurchaseCreateRequest;

export interface CoursePurchaseResponse {
  coursePurchaseId: string;
  studentPerson: PersonResponse;
  trainingPlanId: string;
  debitTransactionId: string;
}

export interface CoursePurchaseSimpleResponse {
  coursePurchaseId: string;
  studentPerson: PersonSimpleResponse;
  trainingPlanId: string;
  debitTransactionId: string;
}

export interface CoursePurchaseListParams {
  page?: number;
  size?: number;
  sort?: string | string[];
}
