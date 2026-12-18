import { render, screen } from "@testing-library/react-native";

import { PushDeliveryTiles } from "./PushDeliveryTiles";

it("labels ACCEPTED as 'FCM tiếp nhận', never 'đã nhận'", async () => {
  await render(
    <PushDeliveryTiles
      stats={{ unit: "ACCOUNT", total: 10, pending: 1, processing: 1, accepted: 6, failed: 2, skipped: 0 }}
    />,
  );
  expect(screen.getByText("FCM tiếp nhận")).toBeTruthy();
  expect(screen.getByText("Thất bại")).toBeTruthy();
  expect(screen.getByText("Không push")).toBeTruthy();
  expect(screen.queryByText(/^đã nhận$/i)).toBeNull();
});
