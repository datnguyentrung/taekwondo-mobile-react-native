import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Permission, useCan } from '@/features/authorization';
import { invalidateEntity } from '@/infrastructure/query/invalidateEntity';
import { useCachedQuery } from '@/infrastructure/query/persistedQuery';
import { useQueryPersistence } from '@/features/authentication/hooks/useQueryPersistence';
import { listTrainingPlanCourseCatalog, trainingPlanAddonApi, trainingPlanApi } from '../api/trainingPlanApi';
import type * as Dto from '../api/trainingPlan.dto';
export const trainingPlanKeys = { all: ['training-plans'] as const, list: (params?: Dto.TrainingPlanListParams) => [...trainingPlanKeys.all, 'list', params] as const, detail: (id?: string) => [...trainingPlanKeys.all, 'detail', id ?? ''] as const, addons: (params?: Dto.TrainingPlanAddonListParams) => [...trainingPlanKeys.all, 'addons', params] as const };
export function useTrainingPlans(params: Dto.TrainingPlanListParams = {}, options?: { enabled?: boolean }) {
  const canRead = useCan(Permission.TRAINING_PLAN_READ);
  return useCachedQuery({
    persistence: useQueryPersistence('STANDARD', 'person'),
    queryKey: trainingPlanKeys.list(params),
    queryFn: () => trainingPlanApi.list(params),
    enabled: (options?.enabled ?? true) && canRead,
  });
}
export function useTrainingPlan(id?: string, options?: { enabled?: boolean }) {
  const canRead = useCan(Permission.TRAINING_PLAN_READ);
  return useCachedQuery({
    persistence: useQueryPersistence('STANDARD', 'person'),
    queryKey: trainingPlanKeys.detail(id),
    queryFn: () => trainingPlanApi.get(id!),
    enabled: (options?.enabled ?? true) && canRead && Boolean(id),
  });
}
export function useTrainingPlanAddons(params: Dto.TrainingPlanAddonListParams = {}, options?: { enabled?: boolean }) {
  const canRead = useCan(Permission.TRAINING_PLAN_READ);
  return useCachedQuery({
    persistence: useQueryPersistence('STANDARD', 'person'),
    queryKey: trainingPlanKeys.addons(params),
    queryFn: () => trainingPlanAddonApi.list(params),
    enabled: (options?.enabled ?? true) && canRead,
  });
}
function useInvalidate() { const client = useQueryClient(); return () => invalidateEntity(client, trainingPlanKeys.all); }
export function useCreateTrainingPlan() { const done=useInvalidate(); return useMutation({mutationFn:(r:Dto.TrainingPlanCreateRequest)=>trainingPlanApi.create(r),onSuccess:done}); }
export function useUpdateTrainingPlan() { const done=useInvalidate(); return useMutation({mutationFn:({id,request}:{id:string;request:Dto.TrainingPlanUpdateRequest})=>trainingPlanApi.update(id,request),onSuccess:done}); }
export function useDeleteTrainingPlan() { const done=useInvalidate(); return useMutation({mutationFn:({id,signal}:{id:string;signal?:AbortSignal})=>trainingPlanApi.remove(id,signal),onSuccess:done}); }
export function useCreateTrainingPlanAddon() { const done=useInvalidate(); return useMutation({mutationFn:(r:Dto.TrainingPlanAddonCreateRequest)=>trainingPlanAddonApi.create(r),onSuccess:done}); }
export function useUpdateTrainingPlanAddon() { const done=useInvalidate(); return useMutation({mutationFn:({id,request}:{id:string;request:Dto.TrainingPlanAddonUpdateRequest})=>trainingPlanAddonApi.update(id,request),onSuccess:done}); }
export function useDeleteTrainingPlanAddon() { const done=useInvalidate(); return useMutation({mutationFn:({id,signal}:{id:string;signal?:AbortSignal})=>trainingPlanAddonApi.remove(id,signal),onSuccess:done}); }

export function useTrainingPlanCourseCatalog(courseId?: string, options?: { enabled?: boolean }) {
  const canRead = useCan(Permission.TRAINING_PLAN_READ);
  return useCachedQuery({
    persistence: useQueryPersistence('STANDARD', 'person'),
    queryKey: [...trainingPlanKeys.all, 'course-catalog', courseId ?? 'all'],
    queryFn: ({ signal }) => listTrainingPlanCourseCatalog(signal, courseId ? {courseId} : {}),
    enabled: (options?.enabled ?? true) && canRead,
  });
}
