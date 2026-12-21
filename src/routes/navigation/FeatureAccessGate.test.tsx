import { render, fireEvent } from '@testing-library/react-native';
import { Text } from 'react-native';
import { FeatureAccessGate } from './FeatureAccessGate';
import { useFeatureFlagState } from '@/features/activities';
import { useAuthStatus } from '@/features/authentication';
import { featureForPath } from '@/features/activities/domain/featureRoutes';

const mockReplace = jest.fn();
const mockShowToast = jest.fn();

jest.mock('expo-router', () => ({
  usePathname: () => '/tkd',
  useGlobalSearchParams: () => ({}),
  useRouter: () => ({ replace: mockReplace }),
}));

jest.mock('@/features/activities/domain/featureRoutes', () => ({
  featureForPath: jest.fn(() => 'sparring'),
}));

jest.mock('@/features/authentication', () => ({
  useAuthStatus: jest.fn(() => 'authenticated'),
}));

jest.mock('@/features/activities', () => ({
  useFeatureFlagState: jest.fn(),
}));

jest.mock('@/shared/ui/Toast', () => ({
  useToast: () => ({ show: mockShowToast }),
}));

jest.mock('@/shared/utils/comingSoon', () => ({
  showComingSoon: jest.fn(),
}));

beforeEach(() => {
  jest.clearAllMocks();
  (featureForPath as jest.Mock).mockReturnValue('sparring');
  (useAuthStatus as jest.Mock).mockReturnValue('authenticated');
});

describe('FeatureAccessGate', () => {
  it('renders children when cached feature is ENABLED even if syncStatus is ERROR (offline read-only)', async () => {
    (useFeatureFlagState as jest.Mock).mockReturnValue({
      status: 'ENABLED',
      enabled: true,
      syncStatus: 'ERROR',
      isSyncing: false,
      isError: true,
      retry: jest.fn(),
    });

    const screen = await render(
      <FeatureAccessGate>
        <Text>Protected Content</Text>
      </FeatureAccessGate>,
    );

    expect(screen.getByText('Protected Content')).toBeTruthy();
    expect(screen.queryByText('Chưa thể xác nhận trạng thái tính năng.')).toBeNull();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('fails closed with retry button and no infinite spinner when UNKNOWN and not syncing', async () => {
    const retry = jest.fn();
    (useFeatureFlagState as jest.Mock).mockReturnValue({
      status: 'UNKNOWN',
      enabled: undefined,
      syncStatus: 'ERROR',
      isSyncing: false,
      isError: true,
      retry,
    });

    const screen = await render(
      <FeatureAccessGate>
        <Text>Protected Content</Text>
      </FeatureAccessGate>,
    );

    expect(screen.getByText('Chưa thể xác nhận trạng thái tính năng.')).toBeTruthy();
    const retryBtn = screen.getByLabelText('Thử đồng bộ lại trạng thái tính năng');
    fireEvent.press(retryBtn);
    expect(retry).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Đang kiểm tra trạng thái tính năng.')).toBeNull();
  });

  it('blocks and redirects to /activities when DISABLED', async () => {
    (useFeatureFlagState as jest.Mock).mockReturnValue({
      status: 'DISABLED',
      enabled: false,
      syncStatus: 'IDLE',
      isSyncing: false,
      isError: false,
      retry: jest.fn(),
    });

    await render(
      <FeatureAccessGate>
        <Text>Protected Content</Text>
      </FeatureAccessGate>,
    );

    expect(mockReplace).toHaveBeenCalledWith('/activities');
  });
});
