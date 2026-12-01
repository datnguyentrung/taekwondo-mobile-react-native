import { trainingPlanApi } from '@/features/training-plan/api/trainingPlanApi';
import type {
  TrainingPlanResponse,
  TrainingPlanSimpleResponse,
} from '@/features/training-plan/api/trainingPlan.dto';
import type { PageResponse } from '@/infrastructure/http/pagination.types';

import type {
  CoursePriceCreateRequest,
  CoursePriceListParams,
  CoursePriceResponse,
  CoursePriceSimpleResponse,
  CoursePriceUpdateRequest,
} from './course-price.dto';

function mapTrainingPlanSimpleToCoursePrice(
  plan: TrainingPlanSimpleResponse,
): CoursePriceSimpleResponse {
  return {
    coursePriceId: plan.trainingPlanId,
    durationMonths: plan.durationMonths,
    sessionCount: plan.includedSessionCount,
    basePrice: plan.basePrice,
    finalPrice: plan.finalPrice,
    status: plan.status,
  };
}

function mapTrainingPlanToCoursePrice(
  plan: TrainingPlanResponse,
): CoursePriceResponse {
  return {
    coursePriceId: plan.trainingPlanId,
    durationMonths: plan.durationMonths,
    sessionCount: plan.includedSessionCount,
    basePrice: plan.basePrice,
    finalPrice: plan.finalPrice,
    status: plan.status,
  };
}

export const coursePriceApi = {
  async list(params?: CoursePriceListParams): Promise<PageResponse<CoursePriceSimpleResponse>> {
    const response = await trainingPlanApi.list({
      status: params?.status,
      page: params?.page,
      size: params?.size,
      sort: params?.sort,
    });
    return {
      ...response,
      content: response.content.map(mapTrainingPlanSimpleToCoursePrice),
    };
  },
  async get(coursePriceId: string): Promise<CoursePriceResponse> {
    const response = await trainingPlanApi.get(coursePriceId);
    return mapTrainingPlanToCoursePrice(response);
  },
  async create(request: CoursePriceCreateRequest): Promise<CoursePriceResponse> {
    const response = await trainingPlanApi.create({
      name: `Gói ${request.durationMonths} tháng`,
      level: 'BASIC',
      durationMonths: request.durationMonths,
      includedSessionCount: request.sessionCount,
      basePrice: request.basePrice,
      finalPrice: request.finalPrice,
      status: request.status,
    });
    return mapTrainingPlanToCoursePrice(response);
  },
  async update(coursePriceId: string, request: CoursePriceUpdateRequest): Promise<CoursePriceResponse> {
    const response = await trainingPlanApi.update(coursePriceId, {
      name: `Gói ${request.durationMonths} tháng`,
      level: 'BASIC',
      durationMonths: request.durationMonths,
      includedSessionCount: request.sessionCount,
      basePrice: request.basePrice,
      finalPrice: request.finalPrice,
      status: request.status,
    });
    return mapTrainingPlanToCoursePrice(response);
  },
  async remove(coursePriceId: string, options?: { signal?: AbortSignal }): Promise<void> {
    await trainingPlanApi.remove(coursePriceId, options?.signal);
  },
};
