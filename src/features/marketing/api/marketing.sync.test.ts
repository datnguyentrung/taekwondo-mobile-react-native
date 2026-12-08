import { javaApi } from '@/infrastructure/http/httpClient';
import { marketingApi } from './marketing.api';
jest.mock('@/infrastructure/http/httpClient', () => ({ javaApi: { post: jest.fn() } }));
it('returns structured cooldown from HTTP 409 for the countdown UI', async () => {
  const data = { status: 'COOLDOWN', nextManualSyncAt: '2026-12-08T11:35:00+07:00', serverTime: '2026-12-08T11:30:00+07:00', reason: 'MANUAL_SYNC_COOLDOWN' };
  jest.mocked(javaApi.post).mockRejectedValue({isAxiosError: true, response: {status: 409, data}});
  await expect(marketingApi.syncContent('post')).resolves.toEqual(data);
});
it('does not swallow unrelated conflicts', async () => {
  const error = {isAxiosError: true, response: {status: 409, data: {code: 'MARKETING_CONFLICT'}}};
  jest.mocked(javaApi.post).mockRejectedValue(error);
  await expect(marketingApi.syncContent('post')).rejects.toBe(error);
});
