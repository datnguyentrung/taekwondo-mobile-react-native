import { render } from "@testing-library/react-native";

import AccountCoursesRoute from "@/app/(app)/account/courses";

const mockScreen = jest.fn((_props: unknown) => null);
let mockPersonId: string | null = "person-1";

jest.mock("@/features/student-enrollment", () => ({
  StudentCoursesScreen: (props: unknown) => mockScreen(props),
}));
jest.mock("@/features/authentication", () => ({
  selectCurrentPersonId: (state: { personId: string | null }) => state.personId,
  useAuthStore: (selector: (state: unknown) => unknown) => selector({ personId: mockPersonId }),
}));

it("loads the courses of the person currently signed in", async () => {
  await render(<AccountCoursesRoute />);
  expect(mockScreen).toHaveBeenCalledWith({ context: "account", studentCode: "person-1" });
});

it("never falls back to another student when no person is selected", async () => {
  mockPersonId = null;
  await render(<AccountCoursesRoute />);
  expect(mockScreen).toHaveBeenLastCalledWith({ context: "account", studentCode: undefined });
});
