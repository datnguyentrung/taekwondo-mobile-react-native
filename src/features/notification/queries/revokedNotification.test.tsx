import { QueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";

import { notificationRecipientApi } from "../api/notificationRecipientApi";
import { useNotificationStore } from "../store/notification.store";
import {
  isRevokedNotificationError,
  notificationKeys,
  purgeRevokedNotification,
} from "./notificationQueries";

jest.mock("@/infrastructure/storage/zustandKeyValueStorage", () => ({
  zustandKeyValueStorage: {
    getItem: jest.fn(() => Promise.resolve(null)),
    setItem: jest.fn(() => Promise.resolve()),
    removeItem: jest.fn(() => Promise.resolve()),
  },
}));
jest.mock("../api/notificationRecipientApi", () => ({
  notificationRecipientApi: { getUnreadCount: jest.fn() },
}));

const getUnread = notificationRecipientApi.getUnreadCount as jest.Mock;

const gone = (code?: string) =>
  new AxiosError("gone", "ERR_BAD_REQUEST", undefined, undefined, {
    status: 410,
    data: code ? { code } : {},
    headers: {},
    statusText: "",
    config: {},
  } as never);

describe("revoked notification handling", () => {
  it("recognises 410 with or without code, not other errors", () => {
    expect(isRevokedNotificationError(gone("ANNOUNCEMENT_REVOKED"))).toBe(true);
    expect(isRevokedNotificationError(gone())).toBe(true);
    expect(isRevokedNotificationError(new Error("x"))).toBe(false);
  });

  it("purges cached detail + list rows and refreshes the unread badge", async () => {
    getUnread.mockResolvedValue({ unreadCount: 2 });
    const client = new QueryClient();
    client.setQueryData(notificationKeys.detail("n1"), { notificationRecipientId: "n1", title: "secret" });
    client.setQueryData(notificationKeys.list({}), {
      pageParams: [0],
      pages: [
        {
          content: [
            { notificationRecipientId: "n1" },
            { notificationRecipientId: "n2" },
          ],
        },
      ],
    });
    useNotificationStore.setState({ unreadCount: 5, hasFetched: true });

    purgeRevokedNotification(client, "n1");
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(client.getQueryData(notificationKeys.detail("n1"))).toBeUndefined();
    const list = client.getQueryData(notificationKeys.list({})) as {
      pages: { content: { notificationRecipientId: string }[] }[];
    };
    expect(list.pages[0].content.map((i) => i.notificationRecipientId)).toEqual(["n2"]);
    expect(getUnread).toHaveBeenCalled();
    expect(useNotificationStore.getState().unreadCount).toBe(2);
  });
});

describe("markRead on revoked", () => {
  it("is classified as revoked (410) so retry/rollback are skipped", () => {
    expect(isRevokedNotificationError(gone("ANNOUNCEMENT_REVOKED"))).toBe(true);
  });
});
