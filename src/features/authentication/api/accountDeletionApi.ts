import { isAxiosError } from 'axios';

import { javaApi } from '@/infrastructure/http/httpClient';

export type AccountDeletionStatus =
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'EXCEPTION_REQUIRED'
  | 'COMPLETED';

export interface CreateAccountDeletionRequest {
  currentPassword: string;
  reason?: string;
}

export interface AccountDeletionRequestResponse {
  requestId: string;
  requestCode: string;
  status: AccountDeletionStatus;
  requestedAt: string;
  deadlineAt: string;
  receiptToken: string;
  receiptExpiresAt: string;
}

export interface AccountDeletionReceiptResponse {
  requestCode: string;
  status: AccountDeletionStatus;
  requestedAt: string;
  deadlineAt: string;
  completedAt: string | null;
  receiptExpiresAt: string;
}

export const ACCOUNT_DELETION_STATUS_META: Record<
  AccountDeletionStatus,
  { label: string; description: string; tone: 'info' | 'warning' | 'success' }
> = {
  PENDING: {
    label: 'Đã tiếp nhận',
    description:
      'Yêu cầu xóa tài khoản đã được ghi nhận và đang chờ hệ thống xử lý.',
    tone: 'info',
  },
  IN_PROGRESS: {
    label: 'Đang xử lý',
    description:
      'Tài khoản đã bị khóa đăng nhập và hệ thống đang xóa dữ liệu tài khoản.',
    tone: 'info',
  },
  EXCEPTION_REQUIRED: {
    label: 'Đang xử lý ngoại lệ',
    description:
      'Yêu cầu đang được quản trị viên xử lý nốt phần ngoại lệ trong thời hạn cam kết.',
    tone: 'warning',
  },
  COMPLETED: {
    label: 'Đã hoàn tất xóa tài khoản',
    description:
      'Tài khoản đăng nhập của bạn đã được xóa hoàn toàn trên toàn bộ hệ thống.',
    tone: 'success',
  },
};

export function formatDeletionDate(iso?: string | null): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

type BackendErrorPayload = {
  code?: string;
  errorCode?: string;
  message?: string;
};

export function extractDeletionErrorCode(error: unknown): string | null {
  if (!isAxiosError<BackendErrorPayload>(error)) return null;
  return error.response?.data?.code ?? error.response?.data?.errorCode ?? null;
}

export function normalizeAccountDeletionError(error: unknown): string {
  if (isAxiosError<BackendErrorPayload>(error)) {
    if (!error.response) {
      return 'Mất kết nối mạng. Bạn có thể thử gửi lại — hệ thống sẽ dùng cùng mã định danh để không tạo yêu cầu trùng lặp.';
    }
    const status = error.response.status;
    const code = extractDeletionErrorCode(error);
    if (code === 'INVALID_CURRENT_PASSWORD') {
      return 'Mật khẩu hiện tại không đúng. Vui lòng kiểm tra lại.';
    }
    if (code === 'DELETION_ALREADY_IN_PROGRESS' || status === 409) {
      return 'Tài khoản này đã có yêu cầu xóa đang được xử lý.';
    }
    if (code === 'DELETION_RECEIPT_NOT_FOUND' || status === 404) {
      return 'Không tìm thấy mã biên nhận. Vui lòng kiểm tra lại chính xác mã đã lưu.';
    }
    if (code === 'DELETION_RECEIPT_EXPIRED' || status === 410) {
      return 'Mã biên nhận đã hết hạn tra cứu (quá 30 ngày).';
    }
    if (code === 'RATE_LIMIT_EXCEEDED' || status === 429) {
      return 'Bạn tra cứu quá nhiều lần. Vui lòng thử lại sau ít phút.';
    }
    if (error.response.data?.message) {
      return error.response.data.message;
    }
  }
  return 'Không thể thực hiện yêu cầu lúc này. Vui lòng thử lại sau.';
}

export const accountDeletionApi = {
  async createRequest(
    request: CreateAccountDeletionRequest,
    idempotencyKey: string,
  ): Promise<AccountDeletionRequestResponse> {
    const response = await javaApi.post<AccountDeletionRequestResponse>(
      '/auth/account-deletion-requests',
      request,
      {
        headers: {
          'Idempotency-Key': idempotencyKey,
        },
      },
    );
    return response.data;
  },

  async lookupReceipt(
    receiptToken: string,
  ): Promise<AccountDeletionReceiptResponse> {
    const trimmed = receiptToken.trim();
    const response = await javaApi.get<AccountDeletionReceiptResponse>(
      `/public/account-deletion-receipts/${encodeURIComponent(trimmed)}`,
    );
    return response.data;
  },
};
