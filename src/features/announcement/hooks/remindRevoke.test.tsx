import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react-native";
import { AxiosError } from "axios";
import type { PropsWithChildren } from "react";

import { announcementApi } from "../api/announcementApi";
import {
  useRemindUnreadAnnouncement,
  useRevokeAnnouncement,
} from "../queries/announcementQueries";

jest.mock("@/infrastructure/query/sqliteQueryCache", () => ({
  ...jest.requireActual("@/infrastructure/query/sqliteQueryCache"),
  useQueryCacheScope: () => ({
    isAuthenticated: true,
    tenantId: "t",
    userId: "u",
    personId: "p",
    permissionSignature: "s",
    scopeKey: "t=t:u=u:p=p:perm=s",
  }),
}));

let mockUuid = 0;
jest.mock("expo-crypto", () => ({ randomUUID: () => `uuid-${++mockUuid}` }));

jest.mock("../api/announcementApi", () => ({
  announcementApi: { remindUnread: jest.fn(), revoke: jest.fn() },
}));

const api = announcementApi as jest.Mocked<typeof announcementApi>;

function wrapper({ children }: PropsWithChildren) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

const ok = {
  announcementId: "a1",
  clientRequestId: "x",
  targetedAccountCount: 3,
  remindCount: 1,
  remindMax: 3,
  nextRemindAvailableAt: "2026-12-19T09:00:00",
  idempotentReplay: false,
};

const timeout = () => new AxiosError("timeout", "ECONNABORTED");
const http = (status: number, code: string) =>
  new AxiosError("x", "ERR_BAD_REQUEST", undefined, undefined, {
    status,
    data: { code },
    headers: {},
    statusText: "",
    config: {},
  } as never);

describe("useRemindUnreadAnnouncement", () => {
  beforeEach(() => jest.clearAllMocks());

  it("keeps the same clientRequestId after a timeout, renews after success", async () => {
    api.remindUnread
      .mockRejectedValueOnce(timeout())
      .mockResolvedValueOnce(ok)
      .mockResolvedValueOnce(ok);
    const { result } = await renderHook(() => useRemindUnreadAnnouncement("a1"), { wrapper });

    await act(async () => {
      await result.current.mutateAsync().catch(() => undefined);
    });
    await act(async () => {
      await result.current.mutateAsync();
    });
    await act(async () => {
      await result.current.mutateAsync();
    });

    const ids = api.remindUnread.mock.calls.map(([, req]) => req.clientRequestId);
    expect(ids[0]).toBe(ids[1]);
    expect(ids[2]).not.toBe(ids[1]);
    expect(api.remindUnread.mock.calls[0][1].channel).toBe("PUSH");
  });

  it("renews the id after a definitive server rejection (cooldown)", async () => {
    api.remindUnread
      .mockRejectedValueOnce(http(429, "ANNOUNCEMENT_REMIND_COOLDOWN"))
      .mockResolvedValueOnce(ok);
    const { result } = await renderHook(() => useRemindUnreadAnnouncement("a1"), { wrapper });
    await act(async () => {
      await result.current.mutateAsync().catch(() => undefined);
    });
    await act(async () => {
      await result.current.mutateAsync();
    });
    const ids = api.remindUnread.mock.calls.map(([, req]) => req.clientRequestId);
    expect(ids[0]).not.toBe(ids[1]);
  });
});

describe("useRevokeAnnouncement", () => {
  it("passes the reason to the api (which trims it)", async () => {
    api.revoke.mockResolvedValue({
      announcementId: "a1",
      revoked: true,
      alreadyRevoked: false,
      revokedAt: "2026-12-18T09:00:00",
      revokeReason: "Gửi nhầm lớp",
      skippedPendingPushCount: 0,
    });
    const { result } = await renderHook(() => useRevokeAnnouncement("a1"), { wrapper });
    await act(async () => {
      await result.current.mutateAsync("  Gửi nhầm lớp ");
    });
    expect(api.revoke).toHaveBeenCalledWith("a1", "  Gửi nhầm lớp ");
  });
});
