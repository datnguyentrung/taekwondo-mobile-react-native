import { fireEvent, render, screen } from "@testing-library/react-native";

import { Checkbox } from "./Checkbox";

describe("Checkbox", () => {
  it("exposes checkbox role/state and toggles on press", async () => {
    const onChange = jest.fn();
    await render(<Checkbox checked={false} onChange={onChange} label="Xác nhận" />);
    const box = screen.getByRole("checkbox", { name: "Xác nhận" });
    expect(box.props.accessibilityState).toMatchObject({ checked: false });
    await fireEvent.press(box);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("does not fire when disabled", async () => {
    const onChange = jest.fn();
    await render(<Checkbox checked disabled onChange={onChange} label="Xác nhận" />);
    await fireEvent.press(screen.getByRole("checkbox", { name: "Xác nhận" }));
    expect(onChange).not.toHaveBeenCalled();
  });
});
