import { act, fireEvent, render, within } from "@testing-library/react-native";

import { SocialAccountDetailScreen } from "./SocialAccountDetailScreen";

const mockToken = jest.fn();
const mockToast = jest.fn();
let mockHasToken = true;
let mockCanUpdate = true;

jest.mock("expo-router", () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock("@/features/authorization/hooks/useAccess", () => ({
  useCan: (permission: string) =>
    permission === "MARKETING_SOCIAL_ACCOUNT_READ" ||
    (permission === "MARKETING_SOCIAL_ACCOUNT_UPDATE" && mockCanUpdate),
}));
jest.mock("@/infrastructure/query/connectivity", () => ({
  useIsReadOnly: () => false,
  useNetworkBlocked: () => false,
}));
jest.mock("@/routes/navigation/components/DefaultHeaderActions", () => ({
  DefaultHeaderActions: () => null,
}));
jest.mock("@/routes/navigation/layouts/StackScreenLayout", () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock("@/shared/ui/BottomSheetWindow", () => ({ BottomSheetWindow: () => null }));
jest.mock("@/shared/ui/SegmentedControl", () => {
  const { Text } = jest.requireActual("react-native");
  return {
    SegmentedControl: ({ onChange }: { onChange: (value: string) => void }) => (
      <Text onPress={() => onChange("config")}>open config</Text>
    ),
  };
});
jest.mock("@/shared/ui/Toast", () => ({ useToast: () => ({ show: mockToast }) }));
jest.mock("../components/AddChannelTeamsSheet", () => ({ AddChannelTeamsSheet: () => null }));
jest.mock("../components/ReconnectChannelTokenSheet", () => ({
  ReconnectChannelTokenSheet: () => null,
}));
jest.mock("../components/MarketingCharts", () => ({ ChannelViewsTrendChart: () => null }));
jest.mock("../components/MarketingSkeletons", () => ({ MarketingDetailSkeleton: () => null }));
jest.mock("../components/MarketingPrimitives", () => ({
  FilterPillButton: () => null,
  KpiMetricCard: () => null,
  formatCompactVi: String,
  formatNumberVi: String,
}));
jest.mock("../store/marketing.store", () => {
  const state = { contents: [], groups: [], fetchContents: jest.fn(), fetchGroups: jest.fn() };
  return { useMarketingStore: (select: (value: typeof state) => unknown) => select(state) };
});
jest.mock("../queries/socialAccountQueries", () => ({
  useMarketingTeamOptions: () => ({ items: [], refetch: jest.fn() }),
  useSocialAccountViewsTrend: () => ({ data: [], refetch: jest.fn() }),
  useSocialAccountActions: () => ({ busy: false, token: mockToken }),
  useSocialAccountDetail: () => ({
    isLoading: false,
    refetch: jest.fn(),
    data: {
      marketingSocialAccountId: "channel-1",
      platform: "FACEBOOK",
      externalAccountId: "123",
      displayName: "Kênh thử",
      marketingTeamIds: [],
      hasToken: mockHasToken,
      active: true,
      updatedAt: "2026-12-24T00:00:00",
      version: 1,
    },
  }),
}));

async function openConfig() {
  const screen = await render(<SocialAccountDetailScreen socialAccountId="channel-1" />);
  await fireEvent.press(screen.getByText("open config"));
  return screen;
}

describe("SocialAccountDetailScreen disconnect", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockHasToken = true;
    mockCanUpdate = true;
    mockToken.mockResolvedValue({});
  });

  it("deletes the stored token only after confirmation", async () => {
    const screen = await openConfig();
    await fireEvent.press(screen.getByText("Ngắt kết nối"));
    expect(mockToken).not.toHaveBeenCalled();

    const dialog = within(screen.getByTestId("confirmation-dialog"));
    await act(async () => {
      fireEvent.press(dialog.getByText("Ngắt kết nối"));
    });

    expect(mockToken).toHaveBeenCalledWith("channel-1", null);
    expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({ variant: "success" }));
  });

  it("reports a failed disconnect", async () => {
    mockToken.mockRejectedValue(new Error("offline"));
    const screen = await openConfig();
    await fireEvent.press(screen.getByText("Ngắt kết nối"));
    await act(async () => {
      fireEvent.press(
        within(screen.getByTestId("confirmation-dialog")).getByText("Ngắt kết nối"),
      );
    });

    expect(mockToast).toHaveBeenCalledWith(expect.objectContaining({ variant: "error" }));
  });

  it.each([
    ["no token is stored", false, true],
    ["the user cannot update channels", true, false],
  ])("hides the action when %s", async (_case, hasToken, canUpdate) => {
    mockHasToken = hasToken;
    mockCanUpdate = canUpdate;
    const screen = await openConfig();
    expect(screen.getByText("Kết nối & Token")).toBeTruthy();
    expect(screen.queryByText("Ngắt kết nối")).toBeNull();
  });
});
