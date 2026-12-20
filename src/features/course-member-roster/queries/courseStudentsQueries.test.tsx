import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import { javaApi } from '@/infrastructure/http/httpClient';
import { useAuthStore } from '@/features/authentication/store/auth.store';
import { Permission } from '@/features/authorization';
import { useCourseStudents } from './courseMemberRosterQueries';

jest.mock('@/infrastructure/http/httpClient', () => ({ javaApi: { get: jest.fn() } }));
it('loads the brief roster endpoint once without enrollment pagination or date filters', async () => {
  useAuthStore.setState({
    permissionSet: new Set([Permission.STUDENT_ENROLLMENT_READ]),
    user: { userId: 'u1', phoneNumber: '0900000000', status: 'ACTIVE', roles: [], permissions: [Permission.STUDENT_ENROLLMENT_READ] },
  });
  const people = [{ personId: 'p1', fullName: 'An', faceImagePath: 'https://example.com/an.jpg' }];
  jest.mocked(javaApi.get).mockResolvedValue({ data: people });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  const hook = await renderHook(() => useCourseStudents('course-1'), {
    wrapper: ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });
  await waitFor(() => expect(hook.result.current.isSuccess).toBe(true));
  expect(hook.result.current.data).toEqual(people);
  expect(javaApi.get).toHaveBeenCalledTimes(1);
  expect(javaApi.get).toHaveBeenCalledWith('/student-enrollments/course/course-1/students', { signal: expect.any(AbortSignal) });
  await hook.unmount();
  client.clear();
});
