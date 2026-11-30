import { javaApi } from '@/infrastructure/http/httpClient';
import { listTrainingPlanCourseCatalog } from './trainingPlanApi';

jest.mock('@/infrastructure/http/httpClient', () => ({ javaApi: { get: jest.fn() } }));
const get = jest.mocked(javaApi.get);
beforeEach(() => jest.resetAllMocks());

it('loads all rule pages with cancellation and never fetches plans or courses individually', async () => {
  get.mockResolvedValueOnce({ data: { content: [{ trainingPlanAccessRuleId: 'rule-1' }], totalPages: 2, last: false } });
  get.mockResolvedValueOnce({ data: { content: [{ trainingPlanAccessRuleId: 'rule-2' }], totalPages: 2, last: true } });
  const signal = new AbortController().signal;
  expect(await listTrainingPlanCourseCatalog(signal)).toHaveLength(2);
  expect(get.mock.calls.map(([path]) => path)).toEqual(['/training-plan-access-rules', '/training-plan-access-rules']);
  expect(get).toHaveBeenNthCalledWith(2, '/training-plan-access-rules', { params: { page: 1, size: 100, sort: 'trainingPlanAccessRuleId,asc' }, signal });
});

it('propagates a failed page rather than showing a partial course group', async () => {
  get.mockResolvedValueOnce({ data: { content: [{ trainingPlanAccessRuleId: 'rule-1' }], totalPages: 2, last: false } });
  get.mockRejectedValueOnce(new Error('offline'));
  await expect(listTrainingPlanCourseCatalog()).rejects.toThrow('offline');
});
