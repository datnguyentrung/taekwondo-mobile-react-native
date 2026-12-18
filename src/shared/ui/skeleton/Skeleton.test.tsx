import { render } from "@testing-library/react-native";
import React from "react";
import { AccessibilityInfo } from "react-native";

import {
  SkeletonAvatar,
  SkeletonBlock,
  SkeletonCard,
  SkeletonList,
  SkeletonTable,
  SkeletonText,
} from "./index";

jest.mock("react-native-reanimated", () => {
  const { View } = require("react-native");
  return {
    __esModule: true,
    default: {
      View,
      createAnimatedComponent: (component: unknown) => component,
    },
    useSharedValue: (initial: number) => ({ value: initial, set: jest.fn() }),
    useAnimatedStyle: (fn: () => object) => fn(),
    interpolate: (_val: number, _input: number[], output: number[]) => output[0],
    withRepeat: (val: unknown) => val,
    withTiming: (val: unknown) => val,
    cancelAnimation: jest.fn(),
    useReducedMotion: () => false,
    Easing: {
      inOut: (fn: unknown) => fn,
      ease: (t: number) => t,
    },
  };
});

describe("Shared Skeleton components", () => {
  beforeEach(() => {
    jest
      .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
      .mockResolvedValue(false);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("renders all 6 skeleton primitives without crashing", async () => {
    const screen = await render(
      <>
        <SkeletonBlock width={120} height={20} />
        <SkeletonText lines={3} />
        <SkeletonAvatar size={48} />
        <SkeletonCard />
        <SkeletonList count={2} accessibilityLabel="Đang tải danh sách test" />
        <SkeletonTable rows={2} columns={3} accessibilityLabel="Đang tải bảng test" />
      </>,
    );

    expect(screen.getByLabelText("Đang tải danh sách test")).toBeTruthy();
    expect(screen.getByLabelText("Đang tải bảng test")).toBeTruthy();
  });

  it("renders SkeletonList with custom renderItem count", async () => {
    const screen = await render(
      <SkeletonList
        count={3}
        renderItem={(index) => (
          <SkeletonCard>
            <SkeletonText lines={1} width={`${50 + index * 10}%`} />
          </SkeletonCard>
        )}
      />,
    );

    expect(screen.getByLabelText("Đang tải danh sách")).toBeTruthy();
  });
});
