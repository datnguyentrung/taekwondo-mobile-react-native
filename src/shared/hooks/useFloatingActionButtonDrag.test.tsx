/* eslint-disable @typescript-eslint/no-require-imports */
import { act, renderHook } from "@testing-library/react-native";
import { useFloatingActionButtonDrag } from "./useFloatingActionButtonDrag";

jest.mock("react-native-gesture-handler", () => ({
  Gesture: {
    Pan: () => {
      const pan = {
        config: {},
        handlers: {},
        enabled(value: boolean) { Object.assign(this.config, { enabled: value }); return this; },
        minDistance() { return this; },
        onFinalize(callback: unknown) { Object.assign(this.handlers, { onFinalize: callback }); return this; },
        maxPointers() { return this; },
        onBegin(callback: unknown) { Object.assign(this.handlers, { onBegin: callback }); return this; },
        onUpdate(callback: unknown) { Object.assign(this.handlers, { onUpdate: callback }); return this; },
      };
      return pan;
    },
  },
}));

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 24, bottom: 20, left: 0, right: 0 }),
}));

jest.mock("react-native", () => {
  const actual = jest.requireActual("react-native");
  return Object.defineProperty(Object.create(actual), "useWindowDimensions", {
    value: () => ({ width: 400, height: 800, scale: 1, fontScale: 1 }),
  });
});

jest.mock("react-native-reanimated", () => {
  const { useRef } = require("react");
  return {
    __esModule: true,
    default: { createAnimatedComponent: (component: unknown) => component },
    cancelAnimation: () => {},
    Easing: { out: (value: unknown) => value, cubic: 0 },
    ReduceMotion: { System: "system" },
    withTiming: (value: unknown) => value,
    useAnimatedRef: () => useRef(null),
    useSharedValue: (initial: unknown) => {
      const ref = useRef(null);
      if (!ref.current) {
        let value = initial;
        ref.current = { get: () => value, set: (next: unknown) => { value = next; } };
      }
      return ref.current;
    },
    useAnimatedStyle: (callback: () => unknown) => callback(),
    // Base position is (300, 600), with an 80px touch target.
    measure: () => ({ pageX: 300, pageY: 600, width: 80, height: 80 }),
  };
});

describe("FAB drag behavior", () => {
  it("keeps a dragged button inside the safe screen edges", async () => {
    const { result } = await renderHook(() => useFloatingActionButtonDrag(true));
    await act(() => {
      result.current.gesture.handlers.onBegin?.({} as never);
      result.current.gesture.handlers.onUpdate?.({ translationX: -1000, translationY: -1000 } as never);
    });
    expect(result.current.offset.get()).toEqual({ x: -284, y: -568 });

    await act(() => {
      result.current.gesture.handlers.onUpdate?.({ translationX: 1000, translationY: 1000 } as never);
    });
    expect(result.current.offset.get()).toEqual({ x: 4, y: 92 });
  });

  it("keeps the drop position and accumulates the next drag", async () => {
    const { result } = await renderHook(() => useFloatingActionButtonDrag(true));
    await act(() => {
      result.current.gesture.handlers.onBegin?.({} as never);
      result.current.gesture.handlers.onUpdate?.({ translationX: -50, translationY: -60 } as never);
      result.current.gesture.handlers.onBegin?.({} as never);
      result.current.gesture.handlers.onUpdate?.({ translationX: -20, translationY: -30 } as never);
    });
    expect(result.current.offset.get()).toEqual({ x: -70, y: -90 });
    await act(() => result.current.gesture.handlers.onFinalize?.({} as never, true));
    expect(result.current.offset.get().y).toBe(-90);
  });

  it("disables dragging and restores the layout position when switched off", async () => {
    const { result, rerender } = await renderHook(
      ({ enabled }: { enabled: boolean }) => useFloatingActionButtonDrag(enabled),
      { initialProps: { enabled: true } },
    );
    await act(() => {
      result.current.gesture.handlers.onBegin?.({} as never);
      result.current.gesture.handlers.onUpdate?.({ translationX: -40, translationY: -40 } as never);
    });
    await rerender({ enabled: false });
    expect(result.current.gesture.config.enabled).toBe(false);
    expect(result.current.offset.get()).toEqual({ x: 0, y: 0 });
  });
});
