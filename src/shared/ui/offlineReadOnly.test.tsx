import { act, fireEvent, render, screen } from "@testing-library/react-native";

import { connectivity } from "@/infrastructure/query/connectivity";
import { AdminAddIconButton, AdminButton } from "@/shared/ui/admin/AdministrationPrimitives";
import { PrimaryActionButton } from "@/shared/ui/commerce/CommercePrimitives";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";

jest.mock("@/shared/ui/BottomSheetWindow", () => ({ BottomSheetWindow: () => null }));
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

async function goOffline() {
  await act(async () => { connectivity.setDeviceOnline(false); });
}

describe("offline read-only primitives", () => {
  beforeEach(() => { connectivity.reset(); });

  it("AdminButton: requiresNetwork disables only while offline and keeps own disabled state", async () => {
    const onPress = jest.fn();
    await render(<AdminButton label="Lưu" requiresNetwork onPress={onPress} />);
    await fireEvent.press(screen.getByLabelText("Lưu"));
    expect(onPress).toHaveBeenCalledTimes(1);

    await goOffline();
    expect(screen.getByLabelText("Lưu").props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(screen.getByLabelText("Lưu"));
    expect(onPress).toHaveBeenCalledTimes(1);

    await act(async () => { connectivity.reset(); });
    expect(screen.getByLabelText("Lưu").props.accessibilityState.disabled).toBeFalsy();
  });

  it("AdminButton without requiresNetwork stays usable offline (local actions)", async () => {
    const onPress = jest.fn();
    await render(<AdminButton label="Hủy" onPress={onPress} />);
    await goOffline();
    await fireEvent.press(screen.getByLabelText("Hủy"));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("AdminButton keeps a business disabled state when back online", async () => {
    await render(<AdminButton label="Lưu" requiresNetwork disabled onPress={jest.fn()} />);
    expect(screen.getByLabelText("Lưu").props.accessibilityState.disabled).toBe(true);
  });

  it("AdminAddIconButton is network-bound by default", async () => {
    const onPress = jest.fn();
    await render(<AdminAddIconButton onPress={onPress} accessibilityLabel="Thêm" />);
    await goOffline();
    await fireEvent.press(screen.getByLabelText("Thêm"));
    expect(onPress).not.toHaveBeenCalled();
  });

  it("PrimaryActionButton honours requiresNetwork", async () => {
    const onPress = jest.fn();
    await render(<PrimaryActionButton title="Duyệt" requiresNetwork onPress={onPress} />);
    await goOffline();
    await fireEvent.press(screen.getByLabelText("Duyệt"));
    expect(onPress).not.toHaveBeenCalled();
  });

  it("ConfirmationDialog blocks confirm but still allows cancel offline", async () => {
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    await render(
      <ConfirmationDialog
        visible
        presentation="inline"
        title="Xóa"
        description="?"
        confirmLabel="Xác nhận"
        requiresNetwork
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );
    await goOffline();
    await fireEvent.press(screen.getByText("Xác nhận"));
    expect(onConfirm).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText("Hủy"));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("FloatingActionBar disables only requiresNetwork actions", async () => {
    const save = jest.fn();
    const back = jest.fn();
    await render(
      <FloatingActionBar
        actions={[
          { label: "Quay lại", onPress: back },
          { label: "Lưu", onPress: save, requiresNetwork: true },
        ]}
      />,
    );
    await goOffline();
    await fireEvent.press(screen.getByLabelText("Lưu"));
    await fireEvent.press(screen.getByLabelText("Quay lại"));
    expect(save).not.toHaveBeenCalled();
    expect(back).toHaveBeenCalledTimes(1);
  });
});
