import { AxiosError, AxiosHeaders } from 'axios';

import { getApiErrorCode, getApiErrorMessage, getHttpErrorStatus } from './httpError';

function createAxiosError(status: number): AxiosError {
  return new AxiosError(
    'Request failed',
    'ERR_BAD_REQUEST',
    { headers: new AxiosHeaders() } as never,
    undefined,
    {
      data: null,
      status,
      statusText: String(status),
      headers: {},
      config: { headers: new AxiosHeaders() } as never,
    },
  );
}

describe('http error helpers', () => {
  it('shows the safe schedule quota conflict detail returned by the backend', () => {
    const error = createAxiosError(409);
    error.response!.data = { code: 'COURSE_SCHEDULE_QUOTA_CONFLICT', detail: 'Đổi loại làm sai quota REQUIRED.' };
    expect(getApiErrorMessage(error, 'fallback')).toBe('Đổi loại làm sai quota REQUIRED.');
  });
  it('extracts the response status', () => {
    expect(getHttpErrorStatus(createAxiosError(403))).toBe(403);
    expect(getHttpErrorStatus(new Error('boom'))).toBeNull();
  });

  it('extracts the backend error code when present', () => {
    const error = createAxiosError(502);
    error.response!.data = { code: 'SUPABASE_STORAGE_UPLOAD_FAILED' };

    expect(getApiErrorCode(error)).toBe('SUPABASE_STORAGE_UPLOAD_FAILED');
    expect(getApiErrorCode(new Error('boom'))).toBeNull();
  });

  it('maps LEAVE_REQUEST_REVIEW_ADMIN_REQUIRED 403 to a scope-change message', () => {
    const error = createAxiosError(403);
    error.response!.data = { code: 'LEAVE_REQUEST_REVIEW_ADMIN_REQUIRED' };
    expect(getApiErrorMessage(error, 'fallback')).toBe(
      'Quyền truy cập hoặc phân công lớp của bạn đã thay đổi.',
    );
  });

  it('maps 401/403/404 and network failures to user-facing messages', () => {
    expect(getApiErrorMessage(createAxiosError(401), 'fallback')).toContain(
      'đăng nhập lại',
    );
    expect(getApiErrorMessage(createAxiosError(403), 'fallback')).toContain(
      'không có quyền',
    );
    expect(getApiErrorMessage(createAxiosError(404), 'fallback')).toContain(
      'Không tìm thấy',
    );
    expect(getApiErrorMessage(createAxiosError(409), 'fallback')).toContain(
      'đã được xử lý',
    );
    expect(getApiErrorMessage(createAxiosError(422), 'fallback')).toContain(
      'Dữ liệu gửi lên không hợp lệ',
    );
    expect(
      getApiErrorMessage(new AxiosError('Network Error'), 'fallback'),
    ).toContain('kết nối máy chủ');
    expect(getApiErrorMessage(new Error('custom'), 'fallback')).toBe('custom');
  });
});
