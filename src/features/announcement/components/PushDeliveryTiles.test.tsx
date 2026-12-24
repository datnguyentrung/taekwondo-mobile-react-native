import { render, screen } from "@testing-library/react-native";

import { PushDeliveryTiles } from "./PushDeliveryTiles";

it("labels accepted, failed and skipped push results", async () => {
  await render(
    <PushDeliveryTiles
      stats={{ unit: "ACCOUNT", total: 10, pending: 1, processing: 1, accepted: 6, failed: 2, skipped: 0 }}
    />,
  );
  expect(screen.getByText("Đã nhận")).toBeTruthy();
  expect(screen.getByText("Thất bại")).toBeTruthy();
  expect(screen.getByText("Không gửi được")).toBeTruthy();
});
