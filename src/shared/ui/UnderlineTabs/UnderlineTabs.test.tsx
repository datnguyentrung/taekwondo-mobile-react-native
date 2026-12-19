import React from "react";
import { fireEvent, render } from "@testing-library/react-native";

import { UnderlineTabs } from "./UnderlineTabs";

jest.mock("react-native-reanimated", () => {
  const { View } = require("react-native");
  return {
    __esModule: true,
    default: {
      View,
      createAnimatedComponent: (component: unknown) => component,
    },
    useSharedValue: (initial: number) => ({
      value: initial,
      get: () => initial,
      set: jest.fn(),
    }),
    useAnimatedStyle: (fn: () => object) => fn(),
    withTiming: (val: unknown) => val,
    useReducedMotion: () => false,
    ReduceMotion: { System: "system" },
    Easing: {
      out: (fn: unknown) => fn,
      cubic: (t: number) => t,
    },
  };
});

describe("UnderlineTabs", () => {
  const items = [
    { value: "pending", label: "Chờ duyệt", count: 5 },
    { value: "approved", label: "Đã duyệt", count: 0 },
    { value: "rejected", label: "Từ chối", disabled: true },
  ] as const;

  it("renders labels and optional counts including 0", async () => {
    const screen = await render(
      <UnderlineTabs
        testID="leave-tabs"
        items={items}
        value="pending"
        onChange={jest.fn()}
      />,
    );

    expect(screen.getByTestId("leave-tabs-tab-pending")).toBeTruthy();
    expect(screen.getByLabelText("Chờ duyệt (5)")).toBeTruthy();
    expect(screen.getByLabelText("Đã duyệt (0)")).toBeTruthy();
  });

  it("calls onChange only for enabled inactive tabs", async () => {
    const onChange = jest.fn();
    const screen = await render(
      <UnderlineTabs
        testID="leave-tabs"
        items={items}
        value="pending"
        onChange={onChange}
      />,
    );

    await fireEvent.press(screen.getByTestId("leave-tabs-tab-pending"));
    expect(onChange).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId("leave-tabs-tab-rejected"));
    expect(onChange).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId("leave-tabs-tab-approved"));
    expect(onChange).toHaveBeenCalledWith("approved");
  });

  it("handles empty items and invalid active value safely", async () => {
    const onChange = jest.fn();
    const empty = await render(
      <UnderlineTabs
        testID="empty-tabs"
        items={[]}
        value="none"
        onChange={onChange}
      />,
    );
    expect(empty.getByTestId("empty-tabs")).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();

    const unknown = await render(
      <UnderlineTabs
        testID="unknown-tabs"
        items={items}
        value={"unknown" as "pending"}
        onChange={onChange}
      />,
    );
    expect(unknown.getByTestId("unknown-tabs")).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("renders scrollable mode", async () => {
    const screen = await render(
      <UnderlineTabs
        testID="scroll-tabs"
        mode="scrollable"
        indicatorWidth="label"
        items={items}
        value="approved"
        onChange={jest.fn()}
      />,
    );

    expect(screen.getByTestId("scroll-tabs-tab-approved")).toBeTruthy();
  });
});
