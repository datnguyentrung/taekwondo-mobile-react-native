import { fireEvent, render } from "@testing-library/react-native";
import type { ReactNode } from "react";

import { LeadEnrollmentProgressCard } from "./LeadEnrollmentProgressCard";

const mockUseIsReadOnly = jest.fn(() => false);
jest.mock("@/infrastructure/query/connectivity", () => ({
  useIsReadOnly: () => mockUseIsReadOnly(),
  useNetworkBlocked: (requiresNetwork = true) =>
    Boolean(requiresNetwork) && mockUseIsReadOnly(),
}));

jest.mock("@/shared/ui/BottomSheetWindow", () => ({
  BottomSheetWindow: ({
    visible,
    children,
  }: {
    visible: boolean;
    children: ReactNode;
  }) => (visible ? <>{children}</> : null),
}));

describe("LeadEnrollmentProgressCard", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseIsReadOnly.mockReturnValue(false);
  });

  it("renders NEW stage with 3 context-aware actions and triggers contact", async () => {
    const onAction = jest.fn();
    const screen = await render(
      <LeadEnrollmentProgressCard
        status="NEW"
        createdAt="2026-12-11T00:42:00"
        canUpdateLead
        canCreateTrial
        onAction={onAction}
        onMarkLost={jest.fn()}
      />,
    );

    expect(screen.getByText("Giai đoạn 1 / 5")).toBeTruthy();
    expect(screen.getByText("Chưa liên hệ")).toBeTruthy();
    expect(screen.getByText("Xác nhận đã liên hệ")).toBeTruthy();
    expect(screen.getByText("Đặt lịch tập thử")).toBeTruthy();
    expect(screen.getByText("Đăng ký chính thức")).toBeTruthy();

    await fireEvent.press(screen.getByText("Xác nhận đã liên hệ"));
    expect(onAction).toHaveBeenCalledWith("contact");
  });

  it("renders CONTACTED, TRIAL_BOOKED, TRIAL_ATTENDED, CONVERTED, and LOST correctly", async () => {
    const onAction = jest.fn();

    const contacted = await render(
      <LeadEnrollmentProgressCard
        status="CONTACTED"
        canUpdateLead
        canCreateTrial
        onAction={onAction}
      />,
    );
    expect(contacted.getByText("Giai đoạn 2 / 5")).toBeTruthy();
    expect(contacted.getByText("Đã liên hệ")).toBeTruthy();

    const booked = await render(
      <LeadEnrollmentProgressCard
        status="TRIAL_BOOKED"
        canUpdateLead
        canCreateTrial
        onAction={onAction}
      />,
    );
    expect(booked.getByText("Giai đoạn 3 / 5")).toBeTruthy();
    expect(booked.getByText("Xem lịch tập thử")).toBeTruthy();

    const attended = await render(
      <LeadEnrollmentProgressCard
        status="TRIAL_ATTENDED"
        canUpdateLead
        canCreateTrial
        onAction={onAction}
      />,
    );
    expect(attended.getByText("Giai đoạn 4 / 5")).toBeTruthy();
    expect(attended.getByText("Đặt thêm lịch tập thử")).toBeTruthy();

    const converted = await render(
      <LeadEnrollmentProgressCard
        status="CONVERTED"
        canUpdateLead
        canCreateTrial
        onAction={onAction}
      />,
    );
    expect(converted.getByText("Giai đoạn 5 / 5")).toBeTruthy();
    expect(converted.getByText("Đã đăng ký chính thức")).toBeTruthy();
    expect(converted.queryByText("Xác nhận đã liên hệ")).toBeNull();
    expect(converted.queryByTestId("lead-progress-menu-button")).toBeNull();

    const lost = await render(
      <LeadEnrollmentProgressCard
        status="LOST"
        canUpdateLead
        canCreateTrial
        onAction={onAction}
      />,
    );
    expect(lost.getByText("Đã ngừng chăm sóc")).toBeTruthy();
    expect(lost.queryByText(/Giai đoạn/)).toBeNull();
    await fireEvent.press(lost.getByText("Mở lại chăm sóc"));
    expect(onAction).toHaveBeenCalledWith("reopen");
  });

  it("toggles accordion timeline and opens mark-lost menu", async () => {
    const onMarkLost = jest.fn();
    const screen = await render(
      <LeadEnrollmentProgressCard
        status="CONTACTED"
        createdAt="2026-12-11T00:42:00"
        lastContactedAt="2026-12-12T09:15:00"
        canUpdateLead
        canCreateTrial
        onAction={jest.fn()}
        onMarkLost={onMarkLost}
      />,
    );

    expect(screen.queryByText("1. Ghi danh mới")).toBeNull();
    await fireEvent.press(screen.getByTestId("lead-progress-accordion"));
    expect(screen.getByText("1. Ghi danh mới")).toBeTruthy();
    expect(screen.getByText("2. Liên hệ tư vấn")).toBeTruthy();
    expect(screen.getByText("Liên hệ gần nhất: 09:15, 12/12/2026")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("lead-progress-menu-button"));
    await fireEvent.press(screen.getByText("Ngừng chăm sóc"));
    expect(onMarkLost).toHaveBeenCalledTimes(1);
  });

  it("disables mutation actions when offline read-only", async () => {
    mockUseIsReadOnly.mockReturnValue(true);
    const onAction = jest.fn();
    const screen = await render(
      <LeadEnrollmentProgressCard
        status="NEW"
        canUpdateLead
        canCreateTrial
        onAction={onAction}
      />,
    );

    await fireEvent.press(screen.getByText("Xác nhận đã liên hệ"));
    expect(onAction).not.toHaveBeenCalled();
  });
});
