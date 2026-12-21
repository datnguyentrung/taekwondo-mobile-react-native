import { fireEvent, render } from "@testing-library/react-native";

import type { AnnouncementRecipientItem } from "../api/announcement.dto";
import AnnouncementRecipientsScreen from "./AnnouncementRecipientsScreen";

jest.mock("expo-router", () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn(), canGoBack: () => true }),
}));

jest.mock("react-native-safe-area-context", () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock("react-native-keyboard-controller", () => ({
  KeyboardAwareScrollView: ({ children }: { children: React.ReactNode }) =>
    children,
}));

jest.mock("@/features/authentication", () => ({}));

const mockUseAnnouncementRecipients = jest.fn();
jest.mock("../queries/announcementQueries", () => ({
  useAnnouncementRecipients: (_id: string | undefined, params: unknown) =>
    mockUseAnnouncementRecipients(params),
}));

jest.mock("@/shared/ui/BottomSheetWindow", () => ({
  BottomSheetWindow: ({
    visible,
    children,
    footer,
  }: {
    visible: boolean;
    children: React.ReactNode;
    footer?: React.ReactNode;
  }) => (visible ? <>{children}{footer}</> : null),
}));

jest.mock("../components/AnnouncementSkeletons", () => ({
  AnnouncementHistorySkeleton: () => null,
}));

const SAMPLE_RECIPIENT: AnnouncementRecipientItem = {
  recipientId: "rec-1",
  recipientUserId: "u-1",
  recipientDisplayName: "Nguyễn Minh Anh",
  contextPersonId: null,
  contextPersonName: null,
  audienceTypes: ["STUDENT"],
  read: true,
  readAt: "2026-12-20T13:02:00",
  pushStatus: "ACCEPTED",
  pushErrorCode: null,
};

describe("AnnouncementRecipientsScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAnnouncementRecipients.mockReturnValue({
      items: [SAMPLE_RECIPIENT],
      isInitialLoading: false,
      isRefreshing: false,
      isError: false,
      isFetchingNextPage: false,
      isLoadMoreError: false,
      refreshFirstPage: jest.fn(),
      loadNextPage: jest.fn(),
      retryNextPage: jest.fn(),
    });
  });

  it("renders recipient row content and opens filter sheet from header button", async () => {
    const screen = await render(
      <AnnouncementRecipientsScreen announcementId="ann-1" />,
    );

    expect(screen.getByText("Nguyễn Minh Anh")).toBeTruthy();
    expect(screen.getByText("Học viên")).toBeTruthy();
    expect(screen.getByText("13:02")).toBeTruthy();

    await fireEvent.press(
      screen.getByTestId("announcement-recipients-filter-button"),
    );
    await fireEvent.press(screen.getByText("Phụ huynh"));
    await fireEvent.press(screen.getByText("Áp dụng"));

    expect(mockUseAnnouncementRecipients).toHaveBeenLastCalledWith(
      expect.objectContaining({ audienceType: "GUARDIAN" }),
    );
  });
});
