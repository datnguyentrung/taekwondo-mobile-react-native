import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { listTrainingPlanCourseCatalog, trainingPlanAccessRuleApi, trainingPlanAddonApi, trainingPlanApi, trainingPlanRequirementApi } from '../api/trainingPlanApi';
import type * as Dto from '../api/trainingPlan.dto';
export const trainingPlanKeys = { all: ['training-plans'] as const, list: (params?: Dto.TrainingPlanListParams) => [...trainingPlanKeys.all, 'list', params] as const, detail: (id?: string) => [...trainingPlanKeys.all, 'detail', id ?? ''] as const, requirements: (params?: Dto.TrainingPlanChildListParams) => [...trainingPlanKeys.all, 'requirements', params] as const, rules: (params?: Dto.TrainingPlanChildListParams) => [...trainingPlanKeys.all, 'rules', params] as const, addons: (params?: Dto.TrainingPlanAddonListParams) => [...trainingPlanKeys.all, 'addons', params] as const };
export function useTrainingPlans(params: Dto.TrainingPlanListParams = {}) { return useQuery({ queryKey: trainingPlanKeys.list(params), queryFn: () => trainingPlanApi.list(params), staleTime: 30_000 }); }
export function useTrainingPlan(id?: string) { return useQuery({ queryKey: trainingPlanKeys.detail(id), queryFn: () => trainingPlanApi.get(id!), enabled: Boolean(id), staleTime: 30_000 }); }
export function useTrainingPlanRequirements(params: Dto.TrainingPlanChildListParams = {}) { return useQuery({ queryKey: trainingPlanKeys.requirements(params), queryFn: () => trainingPlanRequirementApi.list(params), staleTime: 30_000 }); }
export function useTrainingPlanAccessRules(params: Dto.TrainingPlanChildListParams = {}) { return useQuery({ queryKey: trainingPlanKeys.rules(params), queryFn: () => trainingPlanAccessRuleApi.list(params), staleTime: 30_000 }); }
export function useTrainingPlanAddons(params: Dto.TrainingPlanAddonListParams = {}) { return useQuery({ queryKey: trainingPlanKeys.addons(params), queryFn: () => trainingPlanAddonApi.list(params), staleTime: 30_000 }); }
function useInvalidate() { const client = useQueryClient(); return () => client.invalidateQueries({ queryKey: trainingPlanKeys.all }); }
export function useCreateTrainingPlan() { const done=useInvalidate(); return useMutation({mutationFn:(r:Dto.TrainingPlanCreateRequest)=>trainingPlanApi.create(r),onSuccess:done}); }
export function useUpdateTrainingPlan() { const done=useInvalidate(); return useMutation({mutationFn:({id,request}:{id:string;request:Dto.TrainingPlanUpdateRequest})=>trainingPlanApi.update(id,request),onSuccess:done}); }
export function useDeleteTrainingPlan() { const done=useInvalidate(); return useMutation({mutationFn:({id,signal}:{id:string;signal?:AbortSignal})=>trainingPlanApi.remove(id,signal),onSuccess:done}); }
export function useCreateTrainingPlanRequirement() { const done=useInvalidate(); return useMutation({mutationFn:(r:Dto.TrainingPlanRequirementCreateRequest)=>trainingPlanRequirementApi.create(r),onSuccess:done}); }
export function useUpdateTrainingPlanRequirement() { const done=useInvalidate(); return useMutation({mutationFn:({id,request}:{id:string;request:Dto.TrainingPlanRequirementUpdateRequest})=>trainingPlanRequirementApi.update(id,request),onSuccess:done}); }
export function useDeleteTrainingPlanRequirement() { const done=useInvalidate(); return useMutation({mutationFn:({id,signal}:{id:string;signal?:AbortSignal})=>trainingPlanRequirementApi.remove(id,signal),onSuccess:done}); }
export function useCreateTrainingPlanAccessRule() { const done=useInvalidate(); return useMutation({mutationFn:(r:Dto.TrainingPlanAccessRuleCreateRequest)=>trainingPlanAccessRuleApi.create(r),onSuccess:done}); }
export function useUpdateTrainingPlanAccessRule() { const done=useInvalidate(); return useMutation({mutationFn:({id,request}:{id:string;request:Dto.TrainingPlanAccessRuleUpdateRequest})=>trainingPlanAccessRuleApi.update(id,request),onSuccess:done}); }
export function useDeleteTrainingPlanAccessRule() { const done=useInvalidate(); return useMutation({mutationFn:({id,signal}:{id:string;signal?:AbortSignal})=>trainingPlanAccessRuleApi.remove(id,signal),onSuccess:done}); }
export function useCreateTrainingPlanAddon() { const done=useInvalidate(); return useMutation({mutationFn:(r:Dto.TrainingPlanAddonCreateRequest)=>trainingPlanAddonApi.create(r),onSuccess:done}); }
export function useUpdateTrainingPlanAddon() { const done=useInvalidate(); return useMutation({mutationFn:({id,request}:{id:string;request:Dto.TrainingPlanAddonUpdateRequest})=>trainingPlanAddonApi.update(id,request),onSuccess:done}); }
export function useDeleteTrainingPlanAddon() { const done=useInvalidate(); return useMutation({mutationFn:({id,signal}:{id:string;signal?:AbortSignal})=>trainingPlanAddonApi.remove(id,signal),onSuccess:done}); }

export function useTrainingPlanCourseCatalog() {
  return useQuery({
    queryKey: [...trainingPlanKeys.all, 'course-catalog'],
    queryFn: ({ signal }) => listTrainingPlanCourseCatalog(signal),
    staleTime: 30_000,
  });
}
