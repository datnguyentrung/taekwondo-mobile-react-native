import { useQuery } from '@tanstack/react-query';
import { useCachedQuery } from '@/infrastructure/query/persistedQuery';
import { useQueryPersistence } from '@/features/authentication/hooks/useQueryPersistence';
import { enrollmentAddonPurchaseApi } from '../api/enrollmentAddonPurchaseApi';
import type { EnrollmentAddonPurchaseListParams } from '../api/enrollmentAddonPurchase.dto';
export const enrollmentAddonPurchaseKeys = { all: ['enrollment-addon-purchases'] as const, list: (params?: EnrollmentAddonPurchaseListParams) => [...enrollmentAddonPurchaseKeys.all, 'list', params] as const, detail: (id?: string) => [...enrollmentAddonPurchaseKeys.all, 'detail', id ?? ''] as const };
export function useEnrollmentAddonPurchases(params: EnrollmentAddonPurchaseListParams = {}) { return useCachedQuery({
    persistence: useQueryPersistence('STANDARD', 'person'), queryKey: enrollmentAddonPurchaseKeys.list(params), queryFn: () => enrollmentAddonPurchaseApi.list(params) }); }
export function useEnrollmentAddonPurchase(id?: string) { return useCachedQuery({
    persistence: useQueryPersistence('STANDARD', 'person'), queryKey: enrollmentAddonPurchaseKeys.detail(id), queryFn: () => enrollmentAddonPurchaseApi.get(id!), enabled: Boolean(id) }); }
