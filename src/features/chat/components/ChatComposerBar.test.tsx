import { act, fireEvent, render } from "@testing-library/react-native";
import React from "react";
import { AccessibilityInfo, Dimensions, Keyboard, StyleSheet } from "react-native";

import { ChatComposerBar } from "./ChatComposerBar";

jest.mock("expo-haptics", () => ({
  selectionAsync: jest.fn(() => Promise.resolve()),
}));

function buildProps(
  overrides: Partial<React.ComponentProps<typeof ChatComposerBar>> = {},
): React.ComponentProps<typeof ChatComposerBar> {
  return {
    peerName: "TBot",
    value: "",
    onChangeText: jest.fn(),
    onSend: jest.fn(),
    onPickImage: jest.fn(),
    onToggleQuickActions: jest.fn(),
    showQuickActions: true,
    pendingImageUri: null,
    onClearPendingImage: jest.fn(),
    replyingTo: null,
    onCancelReply: jest.fn(),
    onFocusChange: jest.fn(),
    ...overrides,
  };
}

describe("ChatComposerBar", () => {
  beforeEach(() => {
    Dimensions.set({
      window: { width: 393, height: 852, scale: 3, fontScale: 1 },
      screen: { width: 393, height: 852, scale: 3, fontScale: 1 },
    });
    jest
      .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
      .mockResolvedValue(true);
    jest
      .spyOn(AccessibilityInfo, "addEventListener")
      .mockReturnValue({ remove: jest.fn() } as unknown as ReturnType<
        typeof AccessibilityInfo.addEventListener
      >);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("renders compact single-row layout when empty and blurred", async () => {
    const screen = await render(<ChatComposerBar {...buildProps()} />);

    const toolbar = screen.getByTestId("chat-composer-toolbar");
    const toolbarStyle = StyleSheet.flatten(toolbar.props.style);
    expect(toolbarStyle.position).toBe("absolute");
    expect(toolbar.props.pointerEvents).toBe("box-none");

    const input = screen.getByTestId("chat-composer-input");
    expect(StyleSheet.flatten(input.props.style).height).toBe(24);
    expect(input.props.scrollEnabled).toBe(false);

    expect(screen.getByLabelText("Mở menu chức năng")).toBeTruthy();
    expect(
      screen.getByLabelText("Tìm kiếm trong cuộc trò chuyện"),
    ).toBeTruthy();
    expect(screen.getByLabelText("Nhập bằng giọng nói")).toBeTruthy();
    expect(
      screen.getByLabelText("Bắt đầu hội thoại giọng nói"),
    ).toBeTruthy();
    expect(screen.queryByLabelText("Gửi tin nhắn")).toBeNull();
  });

  it("ignores placeholder wrapping height when value is empty", async () => {
    const screen = await render(
      <ChatComposerBar {...buildProps({ value: "" })} />,
    );
    const input = screen.getByTestId("chat-composer-input");

    await fireEvent(input, "contentSizeChange", {
      nativeEvent: { contentSize: { width: 120, height: 72 } },
    });

    const toolbarStyle = StyleSheet.flatten(
      screen.getByTestId("chat-composer-toolbar").props.style,
    );
    expect(toolbarStyle.position).toBe("absolute");
    expect(StyleSheet.flatten(input.props.style).height).toBe(24);
  });

  it("expands on focus and collapses on blur when empty", async () => {
    const onFocusChange = jest.fn();
    const screen = await render(
      <ChatComposerBar {...buildProps({ onFocusChange })} />,
    );
    const input = screen.getByTestId("chat-composer-input");

    await fireEvent(input, "focus");
    expect(onFocusChange).toHaveBeenLastCalledWith(true);
    expect(
      StyleSheet.flatten(
        screen.getByTestId("chat-composer-toolbar").props.style,
      ).position,
    ).toBeUndefined();

    await fireEvent(input, "blur");
    expect(onFocusChange).toHaveBeenLastCalledWith(false);
    expect(
      StyleSheet.flatten(
        screen.getByTestId("chat-composer-toolbar").props.style,
      ).position,
    ).toBe("absolute");
  });

  it("keeps expanded layout when draft exists and keyboard closes", async () => {
    let hideListener: (() => void) | undefined;
    jest.spyOn(Keyboard, "addListener").mockImplementation((event, cb) => {
      if (event === "keyboardDidHide") {
        hideListener = cb as () => void;
      }
      return { remove: jest.fn() } as unknown as ReturnType<
        typeof Keyboard.addListener
      >;
    });

    const onFocusChange = jest.fn();
    const screen = await render(
      <ChatComposerBar
        {...buildProps({ value: "Chào TBot", onFocusChange })}
      />,
    );

    const input = screen.getByTestId("chat-composer-input");
    await fireEvent(input, "focus");
    expect(screen.getByLabelText("Gửi tin nhắn")).toBeTruthy();

    await act(async () => {
      hideListener?.();
    });

    expect(onFocusChange).toHaveBeenLastCalledWith(false);
    expect(
      StyleSheet.flatten(
        screen.getByTestId("chat-composer-toolbar").props.style,
      ).position,
    ).toBeUndefined();
    expect(screen.getByLabelText("Gửi tin nhắn")).toBeTruthy();
  });

  it("collapses on Android keyboardDidHide when empty", async () => {
    let hideListener: (() => void) | undefined;
    jest.spyOn(Keyboard, "addListener").mockImplementation((event, cb) => {
      if (event === "keyboardDidHide") {
        hideListener = cb as () => void;
      }
      return { remove: jest.fn() } as unknown as ReturnType<
        typeof Keyboard.addListener
      >;
    });

    const onFocusChange = jest.fn();
    const screen = await render(
      <ChatComposerBar {...buildProps({ value: "", onFocusChange })} />,
    );

    await fireEvent(screen.getByTestId("chat-composer-input"), "focus");
    expect(
      StyleSheet.flatten(
        screen.getByTestId("chat-composer-toolbar").props.style,
      ).position,
    ).toBeUndefined();

    await act(async () => {
      hideListener?.();
    });

    expect(onFocusChange).toHaveBeenLastCalledWith(false);
    expect(
      StyleSheet.flatten(
        screen.getByTestId("chat-composer-toolbar").props.style,
      ).position,
    ).toBe("absolute");
  });

  it("clamps height to 5 lines, enables internal scroll past 5 lines, and resets on clear", async () => {
    const props = buildProps({ value: "Dòng 1\nDòng 2" });
    const screen = await render(<ChatComposerBar {...props} />);
    const input = screen.getByTestId("chat-composer-input");

    await fireEvent(input, "contentSizeChange", {
      nativeEvent: { contentSize: { width: 300, height: 48 } },
    });
    expect(StyleSheet.flatten(input.props.style).height).toBe(48);
    expect(input.props.scrollEnabled).toBe(false);

    await fireEvent(input, "contentSizeChange", {
      nativeEvent: { contentSize: { width: 300, height: 120 } },
    });
    expect(StyleSheet.flatten(input.props.style).height).toBe(120);
    expect(input.props.scrollEnabled).toBe(false);

    await fireEvent(input, "contentSizeChange", {
      nativeEvent: { contentSize: { width: 300, height: 168 } },
    });
    expect(StyleSheet.flatten(input.props.style).height).toBe(120);
    expect(input.props.scrollEnabled).toBe(true);

    // Simulate send / clear while focused: height resets to 1 line, stays expanded
    await fireEvent(input, "focus");
    await screen.rerender(<ChatComposerBar {...buildProps({ value: "" })} />);
    const resetInput = screen.getByTestId("chat-composer-input");
    expect(StyleSheet.flatten(resetInput.props.style).height).toBe(24);
    expect(resetInput.props.scrollEnabled).toBe(false);
    expect(
      StyleSheet.flatten(
        screen.getByTestId("chat-composer-toolbar").props.style,
      ).position,
    ).toBeUndefined();
  });

  it("stays expanded with attachment or reply preview and opens + menu", async () => {
    const onPickImage = jest.fn();
    const screen = await render(
      <ChatComposerBar
        {...buildProps({
          pendingImageUri: "file:///photo.jpg",
          onPickImage,
        })}
      />,
    );

    expect(screen.getByLabelText("Gửi tin nhắn")).toBeTruthy();
    expect(
      StyleSheet.flatten(
        screen.getByTestId("chat-composer-toolbar").props.style,
      ).position,
    ).toBeUndefined();

    await fireEvent.press(screen.getByLabelText("Mở menu chức năng"));
    expect(screen.getByLabelText("Chọn ảnh")).toBeTruthy();

    // Tapping the text input dismisses the + menu
    await fireEvent(screen.getByTestId("chat-composer-input"), "pressIn");
    expect(screen.queryByLabelText("Chọn ảnh")).toBeNull();

    await fireEvent.press(screen.getByLabelText("Mở menu chức năng"));
    await fireEvent.press(screen.getByLabelText("Chọn ảnh"));
    expect(onPickImage).toHaveBeenCalledTimes(1);
    expect(screen.queryByLabelText("Chọn ảnh")).toBeNull();
  });

  it("scales min and max input height when system fontScale changes", async () => {
    Dimensions.set({
      window: { width: 393, height: 852, scale: 3, fontScale: 1.5 },
      screen: { width: 393, height: 852, scale: 3, fontScale: 1.5 },
    });

    const screen = await render(
      <ChatComposerBar {...buildProps({ value: "Chữ lớn" })} />,
    );
    const input = screen.getByTestId("chat-composer-input");

    expect(StyleSheet.flatten(input.props.style).height).toBe(36);

    await fireEvent(input, "contentSizeChange", {
      nativeEvent: { contentSize: { width: 300, height: 220 } },
    });
    expect(StyleSheet.flatten(input.props.style).height).toBe(180);
    expect(input.props.scrollEnabled).toBe(true);
  });
});
