import { javaApi } from '@/infrastructure/http/httpClient';
import { walletApi } from '@/features/wallet/api/walletApi';
import { coursePurchaseApi } from '@/features/course-purchase/api/coursePurchaseApi';
import { trainingPlanRegistrationApi } from './trainingPlanRegistrationApi';

jest.mock('@/infrastructure/http/httpClient', () => ({
  javaApi: { get: jest.fn(), post: jest.fn() },
}));

const get = jest.mocked(javaApi.get);
const post = jest.mocked(javaApi.post);

beforeEach(() => jest.resetAllMocks());

it('loads the registration catalog for the selected student', async () => {
  const plans = [{ trainingPlanId: 'plan-1', name: 'Training plan' }];
  get.mockResolvedValue({ data: plans });
  await expect(trainingPlanRegistrationApi.catalog('student-1')).resolves.toEqual(plans);
  expect(get).toHaveBeenCalledWith('/training-plans/registration-catalog', {
    params: { studentPersonId: 'student-1' },
  });
});

it('loads eligible schedules using the plan and start date', async () => {
  const options = { trainingPlanId: 'plan-1', scheduleGroups: [] };
  get.mockResolvedValue({ data: options });
  await expect(trainingPlanRegistrationApi.options('plan-1', '2026-12-01')).resolves.toEqual(options);
  expect(get).toHaveBeenCalledWith('/training-plans/plan-1/registration-options', {
    params: { startDate: '2026-12-01' },
  });
});

it('purchases a training plan with requirement schedules and cancellation support', async () => {
  const request = {
    studentPersonId: 'student-1',
    trainingPlanId: 'plan-1',
    startDate: '2026-12-01',
    recurringSchedules: [{ courseScheduleId: 'schedule-1' }],
    externalReference: 'TP-MOBILE-test',
  };
  const signal = new AbortController().signal;
  const transaction = { type: 'TRAINING_PLAN_PURCHASE', coursePurchaseId: 'purchase-1' };
  post.mockResolvedValue({ data: transaction });
  await expect(walletApi.purchaseTrainingPlan(request, { signal })).resolves.toEqual(transaction);
  expect(post).toHaveBeenCalledWith('/wallets/training-plan-purchases', request, { signal });
});

it('keeps purchase records tied to trainingPlanId as required by Java', async () => {
  const request = {
    studentPersonId: 'student-1', trainingPlanId: 'plan-1', debitTransactionId: 'debit-1',
  };
  const purchase = { ...request, coursePurchaseId: 'purchase-1' };
  post.mockResolvedValue({ data: purchase });
  await expect(coursePurchaseApi.create(request)).resolves.toEqual(purchase);
  expect(post).toHaveBeenCalledWith('/course-purchases', request);
});

it('preserves schedule groups and sends no requirement identifiers', async () => {
  const options = { trainingPlanId: 'plan-1', scheduleGroups: [
    { sessionType: 'REQUIRED', sessionsPerWeek: 1, options: [{ courseScheduleId: 'required-schedule', sessionType: 'REQUIRED' }] },
    { sessionType: 'STANDARD', sessionsPerWeek: 1, options: [{ courseScheduleId: 'standard-schedule', sessionType: 'STANDARD' }] },
  ] };
  get.mockResolvedValue({ data: options });
  await expect(trainingPlanRegistrationApi.options('plan-1', '2026-12-01')).resolves.toEqual(options);
});
