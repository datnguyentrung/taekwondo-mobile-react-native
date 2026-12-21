import { fireEvent, render } from "@testing-library/react-native";

import type { AnnouncementHistoryItem } from "../api/announcement.dto";
import AnnouncementManagementScreen from "./AnnouncementManagementScreen";

const mockPush = jest.fn();
jest.mock("expo-router", () => ({
  useRouter: () => ({ push: mockPush, back: jest.fn(), canGoBack: () => true }),
}));

jest.mock("react-native-safe-area-context", () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock("react-native-keyboard-controller", () => ({
  KeyboardAwareScrollView: ({ children }: { children: React.ReactNode }) =>
    children,
}));

jest.mock("@/features/authentication", () => ({
  useAuthStore: (selector: (s: { user?: { userId: string } }) => unknown) =>
    selector({ user: { userId: "user-1" } }),
}));

const mockUseAnnouncementAccess = jest.fn();
jest.mock("../hooks/useAnnouncementAccess", () => ({
  useAnnouncementAccess: () => mockUseAnnouncementAccess(),
}));

const mockUseAnnouncementHistory = jest.fn();
jest.mock("../queries/announcementQueries", () => ({
  useAnnouncementHistory: (params: unknown) =>
    mockUseAnnouncementHistory(params),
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

const SAMPLE_ITEMS: AnnouncementHistoryItem[] = [
  {
    announcementId: "ann-1",
    title: "Mang giày đế tập chạy",
    urgent: false,
    sender: { userId: "user-1", personId: null, displayName: "HLV" },
    targetSummary: "Cơ bản — Ngoài sân",
    status: "COMPLETED",
    recipientCount: 30,
    uniqueAccountCount: 25,
    readCount: 24,
    pushAcceptedCount: 24,
    pushFailedCount: 0,
    publishedAt: "2026-12-20T12:45:00",
    revokedAt: null,
  },
];

describe("AnnouncementManagementScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAnnouncementHistory.mockReturnValue({
      items: SAMPLE_ITEMS,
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

  it("hides 'Tất cả' tab when capabilities.canReadAll is false and never shows 'Bản nháp'", async () => {
    mockUseAnnouncementAccess.mockReturnValue({
      canSend: true,
      canReadHistory: true,
      canAccess: true,
      capabilities: { canReadAll: false, canSend: true },
    });

    const screen = await render(<AnnouncementManagementScreen />);
    expect(screen.getByText("Của tôi")).toBeTruthy();
    expect(screen.queryByText("Tất cả")).toBeNull();
    expect(screen.queryByText("Bản nháp")).toBeNull();
    expect(screen.queryByText("Tạo thông báo")).toBeNull();
    expect(
      screen.getByTestId("announcement-management-add-button"),
    ).toBeTruthy();
    expect(mockUseAnnouncementHistory).toHaveBeenCalledWith(
      expect.objectContaining({ senderUserId: "user-1" }),
    );
  });

  it("shows 'Tất cả' tab when capabilities.canReadAll is true and switches senderUserId", async () => {
    mockUseAnnouncementAccess.mockReturnValue({
      canSend: false,
      canReadHistory: true,
      canAccess: true,
      capabilities: { canReadAll: true, canSend: false },
    });

    const screen = await render(<AnnouncementManagementScreen />);
    expect(
      screen.queryByTestId("announcement-management-add-button"),
    ).toBeNull();
    await fireEvent.press(screen.getByText("Tất cả"));
    expect(mockUseAnnouncementHistory).toHaveBeenLastCalledWith(
      expect.objectContaining({ senderUserId: undefined }),
    );
  });

  it("navigates to detail screen on item press and applies filters from header sheet", async () => {
    mockUseAnnouncementAccess.mockReturnValue({
      canSend: true,
      canReadHistory: true,
      canAccess: true,
      capabilities: { canReadAll: true, canSend: true },
    });

    const screen = await render(<AnnouncementManagementScreen />);
    expect(screen.getByText("24/30 đã đọc")).toBeTruthy();

    await fireEvent.press(screen.getByText("Mang giày đế tập chạy"));
    expect(mockPush).toHaveBeenCalledWith("/announcements/ann-1");

    await fireEvent.press(
      screen.getByTestId("announcement-management-filter-button"),
    );
    await fireEvent.press(screen.getByText("Khóa học"));
    await fireEvent.press(screen.getByText("Áp dụng"));

    expect(mockUseAnnouncementHistory).toHaveBeenLastCalledWith(
      expect.objectContaining({ targetType: "COURSE" }),
    );
  });
});
