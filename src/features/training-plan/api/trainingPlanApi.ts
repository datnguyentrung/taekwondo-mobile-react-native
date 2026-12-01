import { javaApi } from '@/infrastructure/http/httpClient';
import type { PageResponse } from '@/infrastructure/http/pagination.types';
import type * as Dto from './trainingPlan.dto';
function resourceClient<TSimple, TResponse, TCreate, TUpdate>(path: string) { return { async list(params?: object): Promise<PageResponse<TSimple>> { return (await javaApi.get<PageResponse<TSimple>>(path, { params })).data; }, async get(id: string): Promise<TResponse> { return (await javaApi.get<TResponse>(`${path}/${id}`)).data; }, async create(request: TCreate): Promise<TResponse> { return (await javaApi.post<TResponse>(path, request)).data; }, async update(id: string, request: TUpdate): Promise<TResponse> { return (await javaApi.put<TResponse>(`${path}/${id}`, request)).data; }, async remove(id: string, signal?: AbortSignal): Promise<void> { await javaApi.delete(`${path}/${id}`, { signal }); } }; }
export const trainingPlanApi = resourceClient<Dto.TrainingPlanSimpleResponse, Dto.TrainingPlanResponse, Dto.TrainingPlanCreateRequest, Dto.TrainingPlanUpdateRequest>('/training-plans');
export const trainingPlanRequirementApi = resourceClient<Dto.TrainingPlanRequirementSimpleResponse, Dto.TrainingPlanRequirementResponse, Dto.TrainingPlanRequirementCreateRequest, Dto.TrainingPlanRequirementUpdateRequest>('/training-plan-requirements');
export const trainingPlanAccessRuleApi = resourceClient<Dto.TrainingPlanAccessRuleSimpleResponse, Dto.TrainingPlanAccessRuleResponse, Dto.TrainingPlanAccessRuleCreateRequest, Dto.TrainingPlanAccessRuleUpdateRequest>('/training-plan-access-rules');
export const trainingPlanAddonApi = resourceClient<Dto.TrainingPlanAddonSimpleResponse, Dto.TrainingPlanAddonResponse, Dto.TrainingPlanAddonCreateRequest, Dto.TrainingPlanAddonUpdateRequest>('/training-plan-addons');

/** Fetch every rule page so a course group is never silently truncated. */
export async function listTrainingPlanCourseCatalog(signal?: AbortSignal) {
  const rules: Dto.TrainingPlanAccessRuleSimpleResponse[] = [];
  let page = 0;
  while (true) {
    const response = await javaApi.get<PageResponse<Dto.TrainingPlanAccessRuleSimpleResponse>>(
      '/training-plan-access-rules',
      { params: { page, size: 100, sort: 'trainingPlanAccessRuleId,asc' }, signal },
    );
    rules.push(...response.data.content);
    if (response.data.last || response.data.content.length === 0 || page + 1 >= response.data.totalPages) {
      return rules;
    }
    page += 1;
  }
}
