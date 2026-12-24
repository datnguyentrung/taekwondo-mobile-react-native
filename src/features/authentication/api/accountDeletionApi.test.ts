import { AxiosError, AxiosHeaders } from 'axios';

import { javaApi } from '@/infrastructure/http/httpClient';

import {
  accountDeletionApi,
  normalizeAccountDeletionError,
} from './accountDeletionApi';

jest.mock('@/infrastructure/http/httpClient', () => ({
  javaApi: {
    post: jest.fn(),
    get: jest.fn(),
  },
}));

const mockedJavaApi = javaApi as jest.Mocked<typeof javaApi>;

function makeAxiosError(status?: number, data?: Record<string, unknown>) {
  const headers = new AxiosHeaders();
  return new AxiosError(
    'Request failed',
    status ? 'ERR_BAD_REQUEST' : 'ERR_NETWORK',
    { headers },
    undefined,
    status
      ? {
          status,
          statusText: 'Error',
          headers,
          config: { headers },
          data,
        }
      : undefined,
  );
}

describe('accountDeletionApi', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('sends Idempotency-Key header when creating an account deletion request', async () => {
    const mockResponse = {
      requestId: 'req-1',
      requestCode: 'DEL-20261224-ABC123',
      status: 'PENDING' as const,
      requestedAt: '2026-12-24T10:00:00Z',
      deadlineAt: '2026-12-31T10:00:00Z',
      receiptToken: 'tok-secret-123',
      receiptExpiresAt: '2027-01-23T10:00:00Z',
    };
    mockedJavaApi.post.mockResolvedValueOnce({ data: mockResponse });

    const result = await accountDeletionApi.createRequest(
      { currentPassword: 'secret', reason: 'No longer needed' },
      'idem-uuid-1',
    );

    expect(mockedJavaApi.post).toHaveBeenCalledWith(
      '/auth/account-deletion-requests',
      { currentPassword: 'secret', reason: 'No longer needed' },
      { headers: { 'Idempotency-Key': 'idem-uuid-1' } },
    );
    expect(result).toEqual(mockResponse);
  });

  it('trims and URL-encodes receiptToken on public lookup', async () => {
    const mockReceipt = {
      requestCode: 'DEL-20261224-ABC123',
      status: 'COMPLETED' as const,
      requestedAt: '2026-12-24T10:00:00Z',
      deadlineAt: '2026-12-31T10:00:00Z',
      completedAt: '2026-12-25T10:00:00Z',
      receiptExpiresAt: '2027-01-24T10:00:00Z',
    };
    mockedJavaApi.get.mockResolvedValueOnce({ data: mockReceipt });

    const result = await accountDeletionApi.lookupReceipt('  tok+abc/123  ');

    expect(mockedJavaApi.get).toHaveBeenCalledWith(
      '/public/account-deletion-receipts/tok%2Babc%2F123',
    );
    expect(result).toEqual(mockReceipt);
  });

  it('normalizes backend and network errors clearly', () => {
    expect(
      normalizeAccountDeletionError(
        makeAxiosError(400, { code: 'INVALID_CURRENT_PASSWORD' }),
      ),
    ).toContain('Mật khẩu hiện tại không đúng');

    expect(
      normalizeAccountDeletionError(
        makeAxiosError(409, { code: 'DELETION_ALREADY_IN_PROGRESS' }),
      ),
    ).toContain('đã có yêu cầu xóa');

    expect(
      normalizeAccountDeletionError(
        makeAxiosError(404, { code: 'DELETION_RECEIPT_NOT_FOUND' }),
      ),
    ).toContain('Không tìm thấy mã biên nhận');

    expect(
      normalizeAccountDeletionError(
        makeAxiosError(410, { code: 'DELETION_RECEIPT_EXPIRED' }),
      ),
    ).toContain('hết hạn');

    expect(
      normalizeAccountDeletionError(
        makeAxiosError(429, { code: 'RATE_LIMIT_EXCEEDED' }),
      ),
    ).toContain('quá nhiều lần');

    expect(normalizeAccountDeletionError(makeAxiosError())).toContain(
      'Mất kết nối mạng',
    );
  });
});
