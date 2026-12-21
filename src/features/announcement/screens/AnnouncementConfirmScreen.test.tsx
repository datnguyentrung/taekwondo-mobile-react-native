import { fireEvent, render, waitFor } from "@testing-library/react-native";
import type { ReactNode } from "react";

import AnnouncementConfirmScreen from "./AnnouncementConfirmScreen";

const mockReplace = jest.fn();
const mockBack = jest.fn();
const mockToastShow = jest.fn();
const mockSend = jest.fn();
const mockReset = jest.fn();
const mockSchedule = jest.fn();

jest.mock("expo-router", () => ({
  useRouter: () => ({ replace: mockReplace, back: mockBack }),
}));

jest.mock("@/shared/ui/Toast", () => ({
  useToast: () => ({ show: mockToastShow }),
}));

jest.mock("@/routes/navigation/layouts/StackScreenLayout", () => {
  const { View } = require("react-native");
  return ({
    children,
    floatingContent,
  }: {
    children?: ReactNode;
    floatingContent?: ReactNode;
  }) => (
    <View>
      {children}
      {floatingContent}
    </View>
  );
});

jest.mock("@/shared/ui/FloatingActionBar", () => {
  const { Pressable, Text, View } = require("react-native");
  return {
    FloatingActionBar: ({
      actions,
    }: {
      actions: { key: string; label: string; onPress: () => void; testID?: string }[];
    }) => (
      <View>
        {actions.map((a) => (
          <Pressable key={a.key} testID={a.testID} onPress={a.onPress}>
            <Text>{a.label}</Text>
          </Pressable>
        ))}
      </View>
    ),
  };
});

jest.mock("@/shared/ui/BottomSheetWindow", () => ({ BottomSheetWindow: () => null }));
jest.mock("@/shared/ui/DatePickerSheet", () => ({ DatePickerSheet: () => null }));
jest.mock("@/shared/ui/TimePickerSheet", () => ({ TimePickerSheet: () => null }));

jest.mock("../hooks/useAnnouncementComposer", () => ({
  useAnnouncementComposer: () => ({
    draft: { title: "Tiêu đề", body: "Nội dung", urgent: false, targets: [], audiences: [] },
    preview: {
      canSend: true,
      confirmationReasons: [],
      missingAccountStudentCount: 24,
      uniqueAccountCount: 117,
      pushEligibleAccountCount: 1,
      warnings: ["116 tài khoản chưa có thiết bị push (vẫn nhận trong inbox)"],
      targets: [],
    },
    result: null,
    error: null,
    isSending: false,
    isOnline: true,
    cooldownSeconds: 0,
    canSchedule: false,
    confirmationReasons: [],
    actions: {
      send: mockSend,
      schedule: mockSchedule,
      reset: mockReset,
    },
  }),
}));

describe("AnnouncementConfirmScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("navigates to detail screen after send and resets composer asynchronously", async () => {
    mockSend.mockResolvedValue({ announcementId: "ann-123" });
    const { getByTestId } = await render(<AnnouncementConfirmScreen />);

    fireEvent.press(getByTestId("announcement-confirm-send"));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/announcements/ann-123");
      expect(mockReset).toHaveBeenCalledTimes(1);
    });
    expect(mockReplace.mock.invocationCallOrder[0]).toBeLessThan(
      mockReset.mock.invocationCallOrder[0],
    );
    expect(mockReplace).toHaveBeenCalledTimes(1);
  });

  it("falls back to /notifications when announcementId is missing", async () => {
    mockSend.mockResolvedValue({ announcementId: "" });
    const { getByTestId } = await render(<AnnouncementConfirmScreen />);

    fireEvent.press(getByTestId("announcement-confirm-send"));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/notifications");
      expect(mockReset).toHaveBeenCalledTimes(1);
    });
  });

  it("shows only missing-account student warning and hides stats card and push warnings", async () => {
    const screen = await render(<AnnouncementConfirmScreen />);
    expect(
      screen.getByText("24 học viên chưa có tài khoản nhận thông báo."),
    ).toBeTruthy();
    expect(screen.queryByText(/không đủ điều kiện push/)).toBeNull();
    expect(screen.queryByText(/chưa có thiết bị push/)).toBeNull();
    expect(screen.queryByText("Học viên liên quan")).toBeNull();
  });
});
