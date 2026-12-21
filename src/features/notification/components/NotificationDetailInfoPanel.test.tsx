import { render } from "@testing-library/react-native";

import type { NotificationRecipientMine } from "../api/notification.dto";
import { NotificationDetailInfoPanel } from "./NotificationDetailInfoPanel";

const SAMPLE_DETAIL: NotificationRecipientMine = {
  notificationRecipientId: "nr-1",
  notificationId: "n-1",
  contextPersonId: null,
  title: "THÔNG BÁO XÁC NHẬN DANH SÁCH & LỊCH THI THĂNG ĐAI KỲ IV/2026",
  body: "Kính gửi Quý Phụ huynh!\n\nBan Huấn luyện gửi tới Quý Phụ huynh danh sách các võ sinh.",
  notificationType: "ANNOUNCEMENT",
  referenceType: "ANNOUNCEMENT",
  referenceId: "ann-123",
  urgent: false,
  revoked: false,
  payload: null,
  read: true,
  readAt: "2026-12-21T00:25:00",
  deliveredAt: "2026-12-21T00:22:00",
  notificationRecipientStatus: "SENT",
  createdAt: "2026-12-21T00:22:00",
};

describe("NotificationDetailInfoPanel", () => {
  it("renders article style without cards, badges, or technical fields", async () => {
    const screen = await render(
      <NotificationDetailInfoPanel
        detail={SAMPLE_DETAIL}
        onBackToList={jest.fn()}
      />,
    );

    expect(screen.getByText("THÔNG BÁO CHUNG")).toBeTruthy();
    expect(
      screen.getByText(
        "THÔNG BÁO XÁC NHẬN DANH SÁCH & LỊCH THI THĂNG ĐAI KỲ IV/2026",
      ),
    ).toBeTruthy();
    expect(
      screen.getByText(/Kính gửi Quý Phụ huynh!/),
    ).toBeTruthy();

    expect(screen.queryByText("Thông tin")).toBeNull();
    expect(screen.queryByText("Mã liên kết")).toBeNull();
    expect(screen.queryByText("Loại liên kết")).toBeNull();
    expect(screen.queryByText("Đã đọc")).toBeNull();
  });
});
