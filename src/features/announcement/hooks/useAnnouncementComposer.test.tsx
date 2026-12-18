import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { AxiosError, type AxiosResponse } from "axios";
import * as Crypto from "expo-crypto";
import { useNetworkState } from "expo-network";
import type { PropsWithChildren } from "react";

import type {
  AnnouncementCapabilities,
  AnnouncementPreviewResponse,
  AnnouncementSendResponse,
  ValidateTargetsResponse,
} from "../api/announcement.dto";
import { announcementApi } from "../api/announcementApi";
import type {
  AnnouncementComposerContext,
  AnnouncementSelectedTarget,
} from "../domain/announcement.types";
import { useAnnouncementComposerStore } from "../store/announcementComposer.store";
import { useAnnouncementComposer } from "./useAnnouncementComposer";

const mockStorage = new Map<string, string>();

jest.mock("@/infrastructure/storage/keyValueStorage", () => ({
  keyValueStorage: {
    get: jest.fn((key: string) => Promise.resolve(mockStorage.get(key) ?? null)),
    set: jest.fn((key: string, value: string) => {
      mockStorage.set(key, value);
      return Promise.resolve();
    }),
    remove: jest.fn((key: string) => {
      mockStorage.delete(key);
      return Promise.resolve();
    }),
  },
}));

jest.mock("expo-crypto", () => ({ randomUUID: jest.fn() }));
jest.mock("expo-network", () => ({ useNetworkState: jest.fn() }));

jest.mock("@/infrastructure/query/sqliteQueryCache", () => ({
  ...jest.requireActual("@/infrastructure/query/sqliteQueryCache"),
  useQueryCacheScope: () => ({
    isAuthenticated: true,
    tenantId: "tenant-1",
    userId: "user-1",
    personId: "person-1",
    permissionSignature: "sig",
    scopeKey: "t=tenant-1:u=user-1:p=person-1:perm=sig",
  }),
}));

jest.mock("../api/announcementApi", () => ({
  announcementApi: {
    getCapabilities: jest.fn(),
    validateTargets: jest.fn(),
    preview: jest.fn(),
    send: jest.fn(),
    createScheduled: jest.fn(),
    getRequest: jest.fn(),
    listTargets: jest.fn(),
  },
}));

const api = announcementApi as jest.Mocked<typeof announcementApi>;
const randomUUID = Crypto.randomUUID as jest.Mock;
const networkMock = useNetworkState as jest.Mock;

const capabilities: AnnouncementCapabilities = {
  canSend: true,
  canSendUrgent: true,
  canReadAll: true,
  canRetry: true,
  canReadOwn: true,
  canReadAssigned: true,
  canRemindUnread: false,
  canRevoke: false,
  canSchedule: false,
  canManageTemplates: false,
  allowedTargetTypes: ["TENANT", "BRANCH", "COURSE", "CLASS_SESSION"],
  allowedAudienceTypes: ["STUDENT", "GUARDIAN", "STAFF"],
  limits: { maxTitleLength: 150, maxBodyLength: 1000, maxTargets: 2, maxPageSize: 100 },
};

const validation: ValidateTargetsResponse = {
  canSend: true,
  canSendUrgent: true,
  allowedAudiences: ["STUDENT", "GUARDIAN"],
  targets: [],
};

function previewResponse(
  overrides: Partial<AnnouncementPreviewResponse> = {},
): AnnouncementPreviewResponse {
  return {
    canSend: true,
    studentCount: 10,
    studentAccountCount: 8,
    guardianAccountCount: 9,
    staffAccountCount: 0,
    uniqueAccountCount: 17,
    recipientCount: 19,
    missingAccountStudentCount: 2,
    pushEligibleAccountCount: 12,
    noDeviceAccountCount: 5,
    resolvedAt: "2026-12-18T10:00:00",
    targets: [],
    warnings: [],
    previewToken: "preview-token-1",
    previewExpiresAt: "2026-12-18T10:10:00",
    ...overrides,
  };
}

const sendResponse: AnnouncementSendResponse = {
  announcementId: "ann-1",
  notificationId: "noti-1",
  status: "QUEUED",
  recipientCount: 19,
  uniqueAccountCount: 17,
  pushEligibleAccountCount: 12,
  publishedAt: "2026-12-18T10:01:00",
  idempotentReplay: false,
  queued: true,
};

const sessionTarget: AnnouncementSelectedTarget = {
  type: "CLASS_SESSION",
  id: "session-1",
  displayName: "Buổi tối",
  meta: { courseName: "Taekwondo", sessionDate: "2026-12-20", startTime: "18:00", endTime: "19:00" },
};

const lockedContext: AnnouncementComposerContext = {
  sourceScreen: "test",
  mode: "CONTEXTUAL",
  initialTargets: [sessionTarget],
  lockTargets: true,
};

function axiosFailure(status: number | null, code?: string) {
  if (status === null) return new AxiosError("timeout", "ECONNABORTED");
  const response = { status, data: code ? { code } : {}, headers: {}, statusText: "", config: {} } as unknown as AxiosResponse;
  return new AxiosError("fail", "ERR_BAD_REQUEST", undefined, undefined, response);
}

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } },
  });
  return function Wrapper({ children }: PropsWithChildren) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

async function setup(context: AnnouncementComposerContext = lockedContext) {
  const hook = await renderHook(() => useAnnouncementComposer(), {
    wrapper: createWrapper(),
  });
  await act(async () => {
    useAnnouncementComposerStore.getState().start(context);
  });
  await waitFor(() => expect(hook.result.current.capabilities).toBeDefined());
  // Wait for the (async) hydration from storage to finish before editing.
  await waitFor(() =>
    expect(useAnnouncementComposerStore.getState().session?.hydrated).toBe(true),
  );
  return hook;
}

async function fillContent(
  hook: Awaited<ReturnType<typeof setup>>,
  title = "Nghỉ buổi tập",
  body = "Buổi tập tối nay nghỉ.",
) {
  await act(async () => {
    hook.result.current.actions.setTitle(title);
    hook.result.current.actions.setBody(body);
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockStorage.clear();
  useAnnouncementComposerStore.getState().end();
  let counter = 0;
  randomUUID.mockImplementation(() => `uuid-${(counter += 1)}`);
  networkMock.mockReturnValue({ isConnected: true, isInternetReachable: true });
  api.getCapabilities.mockResolvedValue(capabilities);
  api.validateTargets.mockResolvedValue(validation);
  api.preview.mockResolvedValue(previewResponse());
  api.send.mockResolvedValue(sendResponse);
  api.getRequest.mockRejectedValue(axiosFailure(404, "ANNOUNCEMENT_NOT_FOUND"));
});

describe("useAnnouncementComposer", () => {
  it("only offers audiences common to capabilities and validation", async () => {
    const hook = await setup();
    await waitFor(() =>
      expect(hook.result.current.allowedAudiences).toEqual(["STUDENT", "GUARDIAN"]),
    );
    expect(hook.result.current.draft.audiences).toEqual(["STUDENT", "GUARDIAN"]);
    expect(hook.result.current.locked).toBe(true);
  });

  it("refuses to preview an invalid draft and shows the errors", async () => {
    const hook = await setup();
    let ok = true;
    await act(async () => {
      ok = await hook.result.current.actions.preview();
    });
    expect(ok).toBe(false);
    expect(api.preview).not.toHaveBeenCalled();
    expect(hook.result.current.showErrors).toBe(true);
    expect(hook.result.current.errors.title).toBeDefined();
  });

  it("invalidates the preview (and its token) on ANY edit", async () => {
    const hook = await setup();
    await fillContent(hook);
    await act(async () => {
      await hook.result.current.actions.preview();
    });
    expect(hook.result.current.isPreviewCurrent).toBe(true);
    expect(hook.result.current.preview?.uniqueAccountCount).toBe(17);

    await act(async () => {
      hook.result.current.actions.setBody("Nội dung đã sửa");
    });
    expect(hook.result.current.isPreviewCurrent).toBe(false);
    expect(hook.result.current.preview).toBeNull();
    await waitFor(() =>
      expect(useAnnouncementComposerStore.getState().session?.preview).toBeNull(),
    );

    // audience, urgent, template edits invalidate too
    await act(async () => {
      await hook.result.current.actions.preview();
    });
    expect(hook.result.current.isPreviewCurrent).toBe(true);
    await act(async () => {
      hook.result.current.actions.toggleAudience("GUARDIAN");
    });
    expect(hook.result.current.isPreviewCurrent).toBe(false);
    await act(async () => {
      await hook.result.current.actions.preview();
    });
    await act(async () => {
      hook.result.current.actions.setUrgent(true);
    });
    expect(hook.result.current.isPreviewCurrent).toBe(false);
  });

  it("refuses to send without a current preview", async () => {
    const hook = await setup();
    await fillContent(hook);
    let result: AnnouncementSendResponse | null = sendResponse;
    await act(async () => {
      result = await hook.result.current.actions.send();
    });
    expect(result).toBeNull();
    expect(api.send).not.toHaveBeenCalled();
    expect(hook.result.current.error?.action).toBe("REPREVIEW");
  });

  it("reuses the clientRequestId while nothing changes and regenerates it on edit", async () => {
    const hook = await setup();
    await fillContent(hook);
    await act(async () => {
      await hook.result.current.actions.preview();
    });
    await act(async () => {
      await hook.result.current.actions.preview();
    });
    expect(randomUUID).toHaveBeenCalledTimes(1);
    expect(api.preview.mock.calls[0][0].clientRequestId).toBe("uuid-1");
    expect(api.preview.mock.calls[1][0].clientRequestId).toBe("uuid-1");

    await act(async () => {
      hook.result.current.actions.setTitle("Tiêu đề khác");
    });
    await act(async () => {
      await hook.result.current.actions.preview();
    });
    expect(randomUUID).toHaveBeenCalledTimes(2);
    expect(api.preview.mock.calls[2][0].clientRequestId).toBe("uuid-2");
  });

  it("sends with the preview token and the same clientRequestId, then clears local state", async () => {
    const hook = await setup();
    await fillContent(hook);
    await act(async () => {
      await hook.result.current.actions.preview();
    });
    let result: AnnouncementSendResponse | null = null;
    await act(async () => {
      result = await hook.result.current.actions.send();
    });
    expect(result).toEqual(sendResponse);
    expect(api.send).toHaveBeenCalledTimes(1);
    expect(api.send.mock.calls[0][0]).toMatchObject({
      clientRequestId: "uuid-1",
      previewToken: "preview-token-1",
      title: "Nghỉ buổi tập",
      targets: [{ type: "CLASS_SESSION", id: "session-1" }],
      audiences: ["STUDENT", "GUARDIAN"],
      urgent: false,
    });
    expect(hook.result.current.result?.announcementId).toBe("ann-1");
    // draft + pending are removed, and no token ever hit storage
    await waitFor(() => expect(mockStorage.size).toBe(0));
  });

  it("persists the pending request id (never the token) before sending", async () => {
    api.send.mockImplementation(() => new Promise(() => undefined));
    const hook = await setup();
    await fillContent(hook);
    await act(async () => {
      await hook.result.current.actions.preview();
    });
    await act(async () => {
      void hook.result.current.actions.send();
    });
    await waitFor(() => expect(api.send).toHaveBeenCalledTimes(1));
    const stored = [...mockStorage.entries()]
      .filter(([key]) => key.startsWith("announcement.pending"))
      .map(([, value]) => value)
      .join("");
    expect(stored).toContain("uuid-1");
    expect(stored).not.toContain("preview-token-1");
  });

  it("a failed schedule does not overwrite the preview-bound request id used by send", async () => {
    api.createScheduled.mockRejectedValue(
      axiosFailure(400, "ANNOUNCEMENT_SCHEDULE_INVALID_TIME"),
    );
    const hook = await setup();
    await fillContent(hook);
    await act(async () => {
      await hook.result.current.actions.preview();
    });
    await act(async () => {
      await hook.result.current.actions.schedule("2099-01-01T10:00:00");
    });
    expect(api.createScheduled.mock.calls[0][0].clientRequestId).toBe("uuid-2");
    await act(async () => {
      await hook.result.current.actions.send();
    });
    expect(api.send.mock.calls[0][0]).toMatchObject({
      clientRequestId: "uuid-1",
      previewToken: "preview-token-1",
    });
  });

  it("blocks double submit while a send is in flight", async () => {
    let resolveSend: (value: AnnouncementSendResponse) => void = () => undefined;
    api.send.mockImplementation(
      () => new Promise<AnnouncementSendResponse>((resolve) => { resolveSend = resolve; }),
    );
    const hook = await setup();
    await fillContent(hook);
    await act(async () => {
      await hook.result.current.actions.preview();
    });
    await act(async () => {
      void hook.result.current.actions.send();
      void hook.result.current.actions.send();
    });
    await waitFor(() => expect(api.send).toHaveBeenCalledTimes(1));
    expect(hook.result.current.isSending).toBe(true);
    await act(async () => {
      resolveSend(sendResponse);
    });
    await waitFor(() => expect(hook.result.current.result).not.toBeNull());
    expect(api.send).toHaveBeenCalledTimes(1);
  });

  it("recovers a timed-out send through GET /requests/{id} instead of resending", async () => {
    api.send.mockRejectedValue(axiosFailure(null));
    api.getRequest.mockResolvedValue({
      clientRequestId: "uuid-1",
      announcementId: "ann-9",
      notificationId: "noti-9",
      status: "QUEUED",
      recipientCount: 19,
      uniqueAccountCount: 17,
    });
    const hook = await setup();
    await fillContent(hook);
    await act(async () => {
      await hook.result.current.actions.preview();
    });
    await act(async () => {
      await hook.result.current.actions.send();
    });
    expect(api.getRequest).toHaveBeenCalledWith("uuid-1");
    expect(api.send).toHaveBeenCalledTimes(1);
    expect(hook.result.current.result?.announcementId).toBe("ann-9");
  });

  it("keeps the request id when the timed-out send never reached the server", async () => {
    api.send.mockRejectedValueOnce(axiosFailure(null));
    const hook = await setup();
    await fillContent(hook);
    await act(async () => {
      await hook.result.current.actions.preview();
    });
    await act(async () => {
      await hook.result.current.actions.send();
    });
    expect(hook.result.current.result).toBeNull();
    expect(hook.result.current.error?.message).toContain("không tạo trùng");

    await act(async () => {
      await hook.result.current.actions.send();
    });
    expect(api.send).toHaveBeenCalledTimes(2);
    expect(api.send.mock.calls[1][0].clientRequestId).toBe("uuid-1");
    expect(hook.result.current.result?.announcementId).toBe("ann-1");
  });

  it("drops the preview and asks to re-preview on 409 ANNOUNCEMENT_PREVIEW_CHANGED", async () => {
    api.send.mockRejectedValue(axiosFailure(409, "ANNOUNCEMENT_PREVIEW_CHANGED"));
    const hook = await setup();
    await fillContent(hook);
    await act(async () => {
      await hook.result.current.actions.preview();
    });
    await act(async () => {
      await hook.result.current.actions.send();
    });
    expect(hook.result.current.isPreviewCurrent).toBe(false);
    expect(hook.result.current.error?.action).toBe("REPREVIEW");
    expect(hook.result.current.error?.message).toBe(
      "Danh sách người nhận đã thay đổi. Vui lòng xem trước lại.",
    );
  });

  it("refetches capabilities on 403", async () => {
    api.preview.mockRejectedValue(axiosFailure(403, "ANNOUNCEMENT_ACCESS_DENIED"));
    const hook = await setup();
    await fillContent(hook);
    const before = api.getCapabilities.mock.calls.length;
    await act(async () => {
      await hook.result.current.actions.preview();
    });
    await waitFor(() =>
      expect(api.getCapabilities.mock.calls.length).toBeGreaterThan(before),
    );
    expect(hook.result.current.error?.action).toBe("REFETCH_CAPABILITIES");
  });

  it("starts a cooldown on 429 and blocks further previews", async () => {
    api.preview.mockRejectedValue(
      axiosFailure(429, "ANNOUNCEMENT_RATE_LIMIT_EXCEEDED"),
    );
    const hook = await setup();
    await fillContent(hook);
    await act(async () => {
      await hook.result.current.actions.preview();
    });
    expect(hook.result.current.cooldownSeconds).toBeGreaterThan(0);
    await act(async () => {
      await hook.result.current.actions.preview();
    });
    expect(api.preview).toHaveBeenCalledTimes(1);
  });

  it("blocks preview/send while offline but keeps the local draft", async () => {
    networkMock.mockReturnValue({ isConnected: false, isInternetReachable: false });
    const hook = await setup();
    await fillContent(hook);
    let ok = true;
    await act(async () => {
      ok = await hook.result.current.actions.preview();
    });
    expect(ok).toBe(false);
    expect(api.preview).not.toHaveBeenCalled();
    expect(hook.result.current.error?.message).toContain("Không có kết nối mạng");
    expect(hook.result.current.draft.title).toBe("Nghỉ buổi tập");
    await act(async () => {
      await hook.result.current.actions.dismiss();
    });
    const drafts = [...mockStorage.keys()].filter((key) =>
      key.startsWith("announcement.draft"),
    );
    expect(drafts).toHaveLength(1);
  });

  it("requires explicit confirmation for tenant-wide sends", async () => {
    const hook = await setup({ sourceScreen: "test", mode: "GLOBAL" });
    await act(async () => {
      hook.result.current.actions.selectTargetType("TENANT");
    });
    await fillContent(hook);
    await act(async () => {
      await hook.result.current.actions.preview();
    });
    expect(hook.result.current.confirmationReasons).toContain("TENANT_WIDE");
    await act(async () => {
      await hook.result.current.actions.send();
    });
    expect(api.send).not.toHaveBeenCalled();
    await act(async () => {
      hook.result.current.actions.setConfirmChecked(true);
    });
    await act(async () => {
      await hook.result.current.actions.send();
    });
    expect(api.send).toHaveBeenCalledTimes(1);
  });

  it("keeps TENANT exclusive and enforces maxTargets from capabilities", async () => {
    const hook = await setup({ sourceScreen: "test", mode: "GLOBAL" });
    const option = (id: string) => ({
      type: "COURSE" as const,
      id,
      displayName: `Khóa ${id}`,
    });

    await act(async () => {
      hook.result.current.actions.selectTargetType("TENANT");
    });
    expect(hook.result.current.draft.targets.map((t) => t.type)).toEqual(["TENANT"]);

    await act(async () => {
      hook.result.current.actions.toggleTargetOption(option("a"));
    });
    expect(hook.result.current.draft.targets.map((t) => t.type)).toEqual(["COURSE"]);

    await act(async () => {
      hook.result.current.actions.toggleTargetOption(option("b"));
    });
    let rejected: string | null = null;
    await act(async () => {
      rejected = hook.result.current.actions.toggleTargetOption(option("c"));
    });
    expect(rejected).toBe("LIMIT_EXCEEDED");
    expect(hook.result.current.draft.targets).toHaveLength(2);

    await act(async () => {
      hook.result.current.actions.selectTargetType("TENANT");
    });
    expect(hook.result.current.draft.targets.map((t) => t.type)).toEqual(["TENANT"]);
  });

  it("ignores target edits when the host locked the targets", async () => {
    const hook = await setup();
    await act(async () => {
      hook.result.current.actions.selectTargetType("TENANT");
      hook.result.current.actions.removeTarget(sessionTarget);
    });
    expect(hook.result.current.draft.targets).toEqual([sessionTarget]);
  });

  it("applies a template with variables resolved from the locked target", async () => {
    const hook = await setup();
    let applied: ReturnType<typeof hook.result.current.actions.applyTemplate> = null;
    await act(async () => {
      applied = hook.result.current.actions.applyTemplate("sudden-off");
    });
    expect(applied!.unresolved).toEqual(["ly_do"]);
    expect(hook.result.current.draft.title).toContain("Taekwondo");
    // Unresolved placeholder blocks preview until the user fills it in.
    await act(async () => {
      await hook.result.current.actions.preview();
    });
    expect(api.preview).not.toHaveBeenCalled();
    expect(hook.result.current.errors.placeholders).toContain("{{ly_do}}");
  });

  it("restores a stored draft and pending id on a new session", async () => {
    const first = await setup();
    await fillContent(first, "Bản nháp", "Nội dung nháp");
    await act(async () => {
      await first.result.current.actions.dismiss();
    });
    first.unmount();

    const second = await setup();
    await waitFor(() => expect(second.result.current.draft.title).toBe("Bản nháp"));
    expect(second.result.current.draft.body).toBe("Nội dung nháp");
  });
});
