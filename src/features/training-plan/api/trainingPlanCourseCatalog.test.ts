import { javaApi } from '@/infrastructure/http/httpClient';
import { listTrainingPlanCourseCatalog, trainingPlanApi } from './trainingPlanApi';

jest.mock('@/infrastructure/http/httpClient', () => ({ javaApi: { get: jest.fn(), post: jest.fn(), put: jest.fn() } }));
const get = jest.mocked(javaApi.get);
beforeEach(() => jest.resetAllMocks());

it('loads all plan pages with cancellation without calling retired resources', async () => {
  get.mockResolvedValueOnce({ data: { content: [{ trainingPlanId: 'plan-1' }], totalPages: 2, last: false } });
  get.mockResolvedValueOnce({ data: { content: [{ trainingPlanId: 'plan-2' }], totalPages: 2, last: true } });
  const signal = new AbortController().signal;
  expect(await listTrainingPlanCourseCatalog(signal)).toHaveLength(2);
  expect(get.mock.calls.map(([path]) => path)).toEqual(['/training-plans', '/training-plans']);
  expect(get).toHaveBeenNthCalledWith(2, '/training-plans', { params: { page: 1, size: 100, sort: 'trainingPlanId,asc' }, signal });
});

it('propagates a failed page rather than showing a partial course group', async () => {
  get.mockResolvedValueOnce({ data: { content: [{ trainingPlanId: 'plan-1' }], totalPages: 2, last: false } });
  get.mockRejectedValueOnce(new Error('offline'));
  await expect(listTrainingPlanCourseCatalog()).rejects.toThrow('offline');
});

it('creates a plan with course ownership and both weekly quotas', async () => {
 const request={courseId:'course-1',requiredSessionsPerWeek:1,standardSessionsPerWeek:2,durationMonths:1,includedSessionCount:12,basePrice:100,finalPrice:90,status:'ACTIVE' as const};
 jest.mocked(javaApi.post).mockResolvedValueOnce({data:{trainingPlanId:'plan-1',...request}});
 await trainingPlanApi.create(request);
 expect(javaApi.post).toHaveBeenCalledWith('/training-plans',request);
 expect(jest.mocked(javaApi.post).mock.calls[0][1]).not.toHaveProperty('level');
});
