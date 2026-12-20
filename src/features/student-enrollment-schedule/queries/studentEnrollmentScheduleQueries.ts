import { useQuery } from '@tanstack/react-query';
import { useCachedQuery } from '@/infrastructure/query/persistedQuery';
import { useQueryPersistence } from '@/features/authentication/hooks/useQueryPersistence';
import { studentEnrollmentScheduleApi } from '../api/studentEnrollmentScheduleApi';
export const studentEnrollmentScheduleKeys={all:['student-enrollment-schedules'] as const,list:(id?:string)=>[...studentEnrollmentScheduleKeys.all,'list',id??''] as const,detail:(id?:string)=>[...studentEnrollmentScheduleKeys.all,'detail',id??''] as const};
export function useStudentEnrollmentSchedules(enrollmentId?:string){return useCachedQuery({
    persistence: useQueryPersistence('STANDARD', 'person'),queryKey:studentEnrollmentScheduleKeys.list(enrollmentId),queryFn:()=>studentEnrollmentScheduleApi.list(enrollmentId!),enabled:Boolean(enrollmentId)});}
export function useStudentEnrollmentSchedule(id?:string){return useCachedQuery({
    persistence: useQueryPersistence('STANDARD', 'person'),queryKey:studentEnrollmentScheduleKeys.detail(id),queryFn:()=>studentEnrollmentScheduleApi.get(id!),enabled:Boolean(id)});}
