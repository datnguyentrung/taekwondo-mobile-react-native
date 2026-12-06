import { javaApi } from '@/infrastructure/http/httpClient';
import type { PageResponse } from '@/infrastructure/http/pagination.types';
import type * as Dto from './trainingPlan.dto';
function resourceClient<TSimple, TResponse, TCreate, TUpdate, TGet = TResponse>(path: string) { return { async list(params?: object): Promise<PageResponse<TSimple>> { return (await javaApi.get<PageResponse<TSimple>>(path, { params })).data; }, async get(id: string): Promise<TGet> { return (await javaApi.get<TGet>(`${path}/${id}`)).data; }, async create(request: TCreate): Promise<TResponse> { return (await javaApi.post<TResponse>(path, request)).data; }, async update(id: string, request: TUpdate): Promise<TResponse> { return (await javaApi.put<TResponse>(`${path}/${id}`, request)).data; }, async remove(id: string, signal?: AbortSignal): Promise<void> { await javaApi.delete(`${path}/${id}`, { signal }); } }; }
export const trainingPlanApi = resourceClient<Dto.TrainingPlanSimpleResponse, Dto.TrainingPlanResponse, Dto.TrainingPlanCreateRequest, Dto.TrainingPlanUpdateRequest, Dto.TrainingPlanSimpleResponse>('/training-plans');
export const trainingPlanAddonApi = resourceClient<Dto.TrainingPlanAddonSimpleResponse, Dto.TrainingPlanAddonResponse, Dto.TrainingPlanAddonCreateRequest, Dto.TrainingPlanAddonUpdateRequest>('/training-plan-addons');

/** Read all plan pages; course ownership comes directly from each plan. */
export async function listTrainingPlanCourseCatalog(signal?: AbortSignal, filters: Dto.TrainingPlanListParams = {}) {
  const plans: Dto.TrainingPlanSimpleResponse[] = [];
  for (let page = 0; ; page++) {
    const response = await javaApi.get<PageResponse<Dto.TrainingPlanSimpleResponse>>('/training-plans',
      { params: { ...filters, page, size: 100, sort: 'trainingPlanId,asc' }, signal });
    plans.push(...response.data.content);
    if (response.data.last || !response.data.content.length || page + 1 >= response.data.totalPages) return plans;
  }
}
