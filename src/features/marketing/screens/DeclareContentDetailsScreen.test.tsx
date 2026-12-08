import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { userApi } from '@/features/user';
import { DeclareContentDetailsScreen } from './DeclareContentDetailsScreen';

const mockSave = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn(), dismiss: jest.fn() }) }));
jest.mock('react-native-keyboard-controller', () => ({ KeyboardStickyView: jest.requireActual('react-native').View }));
jest.mock('reicon-react-native', () => ({ Plus: () => null, Trash: () => null }));
jest.mock('@/shared/ui/AppIcon', () => ({ AppIcon: () => null }));
jest.mock('@/shared/ui/Toast', () => ({ useToast: () => ({ show: jest.fn() }) }));
jest.mock('../components/SocialPlatformBadge', () => ({ SocialPlatformBadge: () => null }));
jest.mock('@/features/authentication/store/auth.store', () => ({ useAuthStore: (select: (value: unknown) => unknown) => select({ user: { userId: 'owner', phoneNumber: '123' } }) }));
jest.mock('@/features/user', () => ({ userApi: { get: jest.fn(), list: jest.fn() } }));
jest.mock('../queries/socialAccountQueries', () => ({ useCreateMarketingContent: () => ({ isPending: false, mutateAsync: mockSave }) }));
jest.mock('../store/declareContentDraft.store', () => ({ useDeclareContentDraftStore: (select: (value: unknown) => unknown) => select({ resetDraft: jest.fn(), draft: {
  teamId: 'team', accountId: 'account', platform: 'FACEBOOK', resolved: { canonicalUrl: 'https://www.facebook.com/page/posts/1', externalPostId: 'page_1', title: 'Title', publishedAt: '2026-12-08T10:00:00' },
} }) }));
jest.mock('@/routes/navigation/layouts/StackScreenLayout', () => ({ __esModule: true, default: ({ children, floatingContent }: { children: React.ReactNode; floatingContent: React.ReactNode }) => {
  const { View } = jest.requireActual('react-native'); return <View>{children}{floatingContent}</View>;
} }));
jest.mock('@/shared/ui/FloatingActionBar', () => ({ FloatingActionBar: ({ actions }: { actions: { label: string; disabled?: boolean; onPress: () => void }[] }) => {
  const { Pressable, Text } = jest.requireActual('react-native'); return actions.map(action => <Pressable key={action.label} accessibilityRole="button" accessibilityLabel={action.label} disabled={action.disabled} accessibilityState={{ disabled: action.disabled }} onPress={action.onPress}><Text>{action.label}</Text></Pressable>);
} }));
jest.mock('@/shared/ui/admin/AdministrationPrimitives', () => {
  const { Pressable, Text, View } = jest.requireActual('react-native');
  return {
    AdminPickerField: ({ label, valueLabel, onPress }: { label: string; valueLabel: string; onPress: () => void }) => <Pressable accessibilityLabel={label} onPress={onPress}><Text>{label}</Text><Text>{valueLabel}</Text></Pressable>,
    AdminPickerSheet: ({ visible, title, options, onSelect, onClose }: { visible: boolean; title: string; options: {value: string; label: string}[]; onSelect: (value: string) => void; onClose: () => void }) => visible ? <View><Text>{title}</Text>{options.map(option => <Pressable key={option.value} onPress={() => { onSelect(option.value); onClose(); }}><Text>{option.label}</Text></Pressable>)}</View> : null,
    AdminInfoBanner: ({ children }: { children: React.ReactNode }) => <Text>{children}</Text>,
    AdminEmptyState: ({ message }: { message: string }) => <Text>{message}</Text>,
    AdminButton: ({ label, onPress }: { label: string; onPress: () => void }) => <Pressable onPress={onPress}><Text>{label}</Text></Pressable>,
  };
});

beforeEach(() => { jest.clearAllMocks(); mockSave.mockResolvedValue({}); jest.mocked(userApi.list).mockResolvedValue({content: []} as never); });
it('requires selecting the primary profile and sends that exact user/person pair', async () => {
  jest.mocked(userApi.get).mockResolvedValue({ persons: [{personId: 'person-one', fullName: 'First profile'}, {personId: 'person-two', fullName: 'Second profile'}] } as never);
  const view = await render(<DeclareContentDetailsScreen />);
  await waitFor(() => expect(view.getByText('Second profile')).toBeTruthy());
  expect(view.getByLabelText('Lưu nội dung').props.accessibilityState.disabled).toBe(true);
  fireEvent.press(view.getByText('Second profile'));
  await waitFor(() => expect(view.getByLabelText('Lưu nội dung').props.accessibilityState.disabled).toBe(false));
  expect(view.getByLabelText('Tiêu đề nội dung').props.maxLength).toBe(200);
  fireEvent.changeText(view.getByLabelText('Tiêu đề nội dung'), 'a'.repeat(201));
  await waitFor(() => expect(view.getByText('200/200 ký tự')).toBeTruthy());
  fireEvent.press(view.getByLabelText('Lưu nội dung'));
  await waitFor(() => expect(mockSave).toHaveBeenCalledWith(expect.objectContaining({ primaryUserId: 'owner', primaryPersonId: 'person-two', contributors: [], contentType: 'SHORT_VIDEO', title: 'a'.repeat(200) })));
  await view.unmount();
});
it('does not allow saving an account without profiles', async () => {
  jest.mocked(userApi.get).mockResolvedValue({ persons: [] } as never);
  const view = await render(<DeclareContentDetailsScreen />);
  await waitFor(() => expect(view.getByText('Tài khoản chưa có hồ sơ để chọn.')).toBeTruthy());
  expect(view.getByLabelText('Lưu nội dung').props.accessibilityState.disabled).toBe(true);
  expect(mockSave).not.toHaveBeenCalled();
  await view.unmount();
});
