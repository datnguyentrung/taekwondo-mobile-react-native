import { fireEvent, render, waitFor } from "@testing-library/react-native";
import type { ReactNode } from "react";

import AnnouncementCreateScreen from "./AnnouncementCreateScreen";

const mockReplace = jest.fn();
const mockToastShow = jest.fn();
const mockPreview = jest.fn();
const mockSend = jest.fn();
const mockReset = jest.fn();

jest.mock("expo-router", () => ({
  useRouter: () => ({ replace: mockReplace, back: jest.fn(), canGoBack: () => true }),
}));

jest.mock("@/shared/ui/Toast", () => ({
  useToast: () => ({ show: mockToastShow }),
}));

jest.mock("@/routes/navigation/layouts/StackScreenLayout", () => {
  const { View } = require("react-native");
  return ({ children }: { children?: ReactNode }) => <View>{children}</View>;
});

jest.mock("react-native-safe-area-context", () => ({
  SafeAreaView: ({ children }: { children: ReactNode }) => children,
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock("react-native-keyboard-controller", () => ({
  KeyboardAwareScrollView: ({ children }: { children: ReactNode }) => children,
}));

jest.mock("@/shared/ui/BottomSheetWindow", () => ({ BottomSheetWindow: () => null }));
jest.mock("@/shared/ui/DatePickerSheet", () => ({ DatePickerSheet: () => null }));
jest.mock("@/shared/ui/TimePickerSheet", () => ({ TimePickerSheet: () => null }));
jest.mock("@/shared/ui/ConfirmationDialog", () => {
  const { Pressable, Text, View } = require("react-native");
  return {
    ConfirmationDialog: ({
      visible,
      confirmLabel,
      onConfirm,
    }: {
      visible: boolean;
      confirmLabel: string;
      onConfirm: () => void;
    }) =>
      visible ? (
        <View>
          <Pressable testID="stepflow-confirm-submit" onPress={onConfirm}>
            <Text>{confirmLabel}</Text>
          </Pressable>
        </View>
      ) : null,
  };
});

jest.mock("../components/AnnouncementComposerForm", () => {
  const { Text } = require("react-native");
  return {
    AnnouncementComposerForm: ({ step }: { step?: string }) => (
      <Text>{`form-step-${step}`}</Text>
    ),
  };
});

jest.mock("../hooks/useAnnouncementComposer", () => ({
  useAnnouncementComposer: () => ({
    hasSession: true,
    canSend: true,
    canSchedule: false,
    showAudienceSelector: true,
    isOnline: true,
    isPreviewing: false,
    isSending: false,
    cooldownSeconds: 0,
    confirmationReasons: [],
    confirmationText: "",
    confirmChecked: false,
    result: null,
    error: null,
    errors: {},
    draft: {
      targets: [{ type: "TENANT", id: null, displayName: "Toàn trung tâm" }],
      audiences: ["STUDENT"],
      title: "Lịch nghỉ lễ",
      body: "Nghỉ tập ngày mai",
      urgent: false,
      templateId: null,
    },
    preview: {
      canSend: true,
      missingAccountStudentCount: 0,
      warnings: [],
      targets: [],
    },
    actions: {
      preview: mockPreview,
      send: mockSend,
      reset: mockReset,
      dismiss: jest.fn(),
      setConfirmChecked: jest.fn(),
      schedule: jest.fn(),
    },
  }),
}));

describe("AnnouncementCreateScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPreview.mockResolvedValue(true);
    mockSend.mockResolvedValue({ announcementId: "ann-new" });
  });

  it("walks through 3 StepFlow steps and saves on step 3", async () => {
    const screen = await render(<AnnouncementCreateScreen />);

    expect(screen.getByText("form-step-scope")).toBeTruthy();

    await fireEvent.press(screen.getByText("Tiếp theo"));
    expect(screen.getByText("form-step-content")).toBeTruthy();

    await fireEvent.press(screen.getByText("Tiếp theo"));
    await waitFor(() => expect(mockPreview).toHaveBeenCalledTimes(1));
    expect(screen.getByText("Lịch nghỉ lễ")).toBeTruthy();

    await fireEvent.press(screen.getByText("Lưu"));
    await fireEvent.press(screen.getByTestId("stepflow-confirm-submit"));

    await waitFor(() => {
      expect(mockSend).toHaveBeenCalledTimes(1);
      expect(mockReplace).toHaveBeenCalledWith("/announcements/ann-new");
    });
  });
});
