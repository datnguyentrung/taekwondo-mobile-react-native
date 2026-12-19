import React, { useState } from "react";
import { Text, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { fireEvent, render, waitFor } from "@testing-library/react-native";

import { Colors, colorPrimitives } from "@/theme";

import { StepFlow } from "./StepFlow";
import type { StepFlowStep } from "./stepFlow.types";

const INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

function renderWithSafeArea(ui: React.ReactElement) {
  return render(
    <SafeAreaProvider initialMetrics={INITIAL_METRICS}>{ui}</SafeAreaProvider>,
  );
}

function buildSteps(overrides?: Partial<StepFlowStep>[]): StepFlowStep[] {
  const base: StepFlowStep[] = [
    { key: "info", label: "Thông tin", content: <Text>Nội dung bước 1</Text> },
    { key: "time", label: "Thời gian", content: <Text>Nội dung bước 2</Text> },
    { key: "members", label: "Thành viên", content: <Text>Nội dung bước 3</Text> },
    { key: "confirm", label: "Xác nhận", content: <Text>Nội dung bước 4</Text> },
  ];
  return base.map((step, idx) => ({ ...step, ...(overrides?.[idx] ?? {}) }));
}

describe("StepFlow", () => {
  it("renders numbered steps 1..N and updates FloatingActionBar buttons per step", async () => {
    const screen = await renderWithSafeArea(
      <StepFlow
        steps={buildSteps()}
        onSubmit={jest.fn()}
        confirmDialog={{
          title: "Xác nhận lưu",
          description: "Bạn có chắc muốn lưu không?",
        }}
      />,
    );

    // Step 1: numbers 1..4 visible, only Tiếp theo button shown
    expect(screen.getByText("1")).toBeTruthy();
    expect(screen.getByText("2")).toBeTruthy();
    expect(screen.getByText("3")).toBeTruthy();
    expect(screen.getByText("4")).toBeTruthy();
    expect(screen.getByText("Nội dung bước 1")).toBeTruthy();
    expect(screen.queryByTestId("step-flow-back-button")).toBeNull();
    expect(screen.getByTestId("step-flow-next-button")).toBeTruthy();

    // Move to step 2 -> both Quay lại and Tiếp theo
    await fireEvent.press(screen.getByTestId("step-flow-next-button"));
    expect(screen.getByText("Nội dung bước 2")).toBeTruthy();
    expect(screen.getByTestId("step-flow-back-button")).toBeTruthy();
    expect(screen.getByTestId("step-flow-next-button")).toBeTruthy();

    // Move to step 3 -> both Quay lại and Tiếp theo
    await fireEvent.press(screen.getByTestId("step-flow-next-button"));
    expect(screen.getByText("Nội dung bước 3")).toBeTruthy();
    expect(screen.getByTestId("step-flow-back-button")).toBeTruthy();
    expect(screen.getByTestId("step-flow-next-button")).toBeTruthy();

    // Move to step 4 (last) -> Quay lại and Lưu
    await fireEvent.press(screen.getByTestId("step-flow-next-button"));
    expect(screen.getByText("Nội dung bước 4")).toBeTruthy();
    expect(screen.getByTestId("step-flow-back-button")).toBeTruthy();
    expect(screen.queryByTestId("step-flow-next-button")).toBeNull();
    expect(screen.getByTestId("step-flow-submit-button")).toBeTruthy();
  });

  it("allows going back via button or StepIndicator and resets subsequent step colors when revisionKey changes", async () => {
    function Harness() {
      const [rev1, setRev1] = useState("v1");
      return (
        <View>
          <Text testID="mutate-step-1" onPress={() => setRev1("v2")}>
            Đổi dữ liệu bước 1
          </Text>
          <StepFlow
            steps={buildSteps([{ revisionKey: rev1 }])}
            onSubmit={jest.fn()}
            confirmDialog={{ title: "Lưu", description: "Xác nhận?" }}
          />
        </View>
      );
    }

    const screen = await renderWithSafeArea(<Harness />);

    // Advance to step 3 (index 2)
    await fireEvent.press(screen.getByTestId("step-flow-next-button"));
    await fireEvent.press(screen.getByTestId("step-flow-next-button"));
    expect(screen.getByText("Nội dung bước 3")).toBeTruthy();

    // Tap step 1 on StepIndicator to jump back
    await fireEvent.press(screen.getByTestId("step-indicator-item-0"));
    expect(screen.getByText("Nội dung bước 1")).toBeTruthy();

    // Step 2 (index 1) should still retain completed color before data changes
    const step2Before = screen.getByTestId("step-indicator-item-1");
    expect(step2Before.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ backgroundColor: colorPrimitives.red[100] }),
      ]),
    );

    // Mutate revisionKey on step 1 -> step 2 resets back to default (not completed red)
    await fireEvent.press(screen.getByTestId("mutate-step-1"));
    const step2After = screen.getByTestId("step-indicator-item-1");
    expect(step2After.props.style).not.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ backgroundColor: colorPrimitives.red[100] }),
      ]),
    );
    expect(step2After.props.style).not.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ backgroundColor: Colors.light.primary }),
      ]),
    );
  });

  it("blocks advancing when canProceed is false or onBeforeNext returns false", async () => {
    const onBeforeNext = jest.fn().mockResolvedValue(false);
    const screen = await renderWithSafeArea(
      <StepFlow
        steps={[
          { key: "s1", label: "B1", content: <Text>Nội dung B1</Text>, canProceed: false },
          { key: "s2", label: "B2", content: <Text>Nội dung B2</Text>, onBeforeNext },
        ]}
        onSubmit={jest.fn()}
        confirmDialog={{ title: "Lưu", description: "Xác nhận?" }}
      />,
    );

    await fireEvent.press(screen.getByTestId("step-flow-next-button"));
    expect(screen.getByText("Nội dung B1")).toBeTruthy();

    // Re-render with canProceed true on s1, advance to s2, then test onBeforeNext = false
    await screen.rerender(
      <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
        <StepFlow
          steps={[
            { key: "s1", label: "B1", content: <Text>Nội dung B1</Text>, canProceed: true },
            { key: "s2", label: "B2", content: <Text>Nội dung B2</Text>, onBeforeNext },
          ]}
          onSubmit={jest.fn()}
          confirmDialog={{ title: "Lưu", description: "Xác nhận?" }}
        />
      </SafeAreaProvider>,
    );

    await fireEvent.press(screen.getByTestId("step-flow-next-button"));
    expect(screen.getByText("Nội dung B2")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("step-flow-submit-button"));
    await waitFor(() => expect(onBeforeNext).toHaveBeenCalledTimes(1));
    expect(screen.queryByTestId("confirmation-dialog")).toBeNull();
  });

  it("opens ConfirmationDialog on submit, keeps it open with error on failure, and closes on retry success", async () => {
    const onSubmit = jest
      .fn()
      .mockRejectedValueOnce(new Error("Trùng lịch học tại cơ sở này"))
      .mockResolvedValueOnce(undefined);
    const onSubmitSuccess = jest.fn();
    const onSubmitError = jest.fn();

    const screen = await renderWithSafeArea(
      <StepFlow
        steps={[{ key: "only", label: "Xác nhận", content: <Text>Chi tiết</Text> }]}
        onSubmit={onSubmit}
        onSubmitSuccess={onSubmitSuccess}
        onSubmitError={onSubmitError}
        confirmationPresentation="inline"
        confirmDialog={{
          title: "Xác nhận lưu",
          description: "Lưu thông tin này?",
          confirmLabel: "Đồng ý",
        }}
      />,
    );

    await fireEvent.press(screen.getByTestId("step-flow-submit-button"));
    expect(screen.getByTestId("confirmation-dialog")).toBeTruthy();

    // First confirm fails -> dialog stays open and shows error
    await fireEvent.press(screen.getByText("Đồng ý"));
    await waitFor(() =>
      expect(screen.getByTestId("step-flow-submit-error")).toBeTruthy(),
    );
    expect(screen.getByText("Trùng lịch học tại cơ sở này")).toBeTruthy();
    expect(screen.getByTestId("confirmation-dialog")).toBeTruthy();
    expect(onSubmitError).toHaveBeenCalledTimes(1);
    expect(onSubmitSuccess).not.toHaveBeenCalled();

    // Retry confirm succeeds -> dialog closes and onSubmitSuccess fires
    await fireEvent.press(screen.getByText("Đồng ý"));
    await waitFor(() =>
      expect(screen.queryByTestId("confirmation-dialog")).toBeNull(),
    );
    expect(onSubmitSuccess).toHaveBeenCalledTimes(1);
  });
});
