import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import type { PropsWithChildren } from "react";

import type {
  AnnouncementCapabilities,
  ValidateTargetsResponse,
} from "../api/announcement.dto";
import { announcementApi } from "../api/announcementApi";
import { classSessionTarget, courseTarget } from "../domain/announcementContextTargets";
import { useAnnouncementComposerStore } from "../store/announcementComposer.store";
import { useAnnouncementAction } from "./useAnnouncementAction";
import { useAnnouncementHistoryAccess } from "./useAnnouncementHistoryAccess";
import { useCourseAnnouncementScopes } from "./useCourseAnnouncementScopes";
import { usePersonAnnouncementSelection } from "./usePersonAnnouncementSelection";

let mockScopeKey = "t=tenant-1:u=user-1:p=person-1:perm=sig";
let mockPermissions: string[] = [];
const mockToastShow = jest.fn();

jest.mock("@/infrastructure/query/sqliteQueryCache", () => ({
  ...jest.requireActual("@/infrastructure/query/sqliteQueryCache"),
  useQueryCacheScope: () => ({
    isAuthenticated: true,
    tenantId: "tenant-1",
    userId: "user-1",
    personId: "person-1",
    permissionSignature: "sig",
    scopeKey: mockScopeKey,
  }),
}));

jest.mock("@/features/authorization", () => {
  const actual = jest.requireActual("@/features/authorization");
  return {
    ...actual,
    useCan: (permission: string) => mockPermissions.includes(permission),
    useCanAny: (permissions: readonly string[]) =>
      permissions.some((permission) => mockPermissions.includes(permission)),
  };
});

jest.mock("@/shared/ui/Toast", () => ({
  useToast: () => ({ show: mockToastShow }),
}));

jest.mock("../api/announcementApi", () => ({
  announcementApi: { getCapabilities: jest.fn(), validateTargets: jest.fn() },
}));

const api = announcementApi as jest.Mocked<typeof announcementApi>;

const capabilities = (
  overrides: Partial<AnnouncementCapabilities> = {},
): AnnouncementCapabilities => ({
  canSend: true,
  canSendUrgent: false,
  canReadAll: false,
  canRetry: false,
  canReadOwn: true,
  canReadAssigned: true,
  canRemindUnread: false,
  canRevoke: false,
  canSchedule: false,
  canManageTemplates: false,
  allowedTargetTypes: ["COURSE", "COURSE_SCHEDULE", "CLASS_SESSION", "PERSON"],
  allowedAudienceTypes: ["STUDENT", "GUARDIAN"],
  limits: { maxTitleLength: 150, maxBodyLength: 1000, maxTargets: 2, maxPageSize: 100 },
  ...overrides,
});

function validateResult(
  entries: { type: string; id: string; allowed: boolean; canReadHistory?: boolean }[],
): ValidateTargetsResponse {
  return {
    canSend: entries.every((entry) => entry.allowed),
    canSendUrgent: false,
    allowedAudiences: ["STUDENT", "GUARDIAN"],
    targets: entries.map((entry) => ({
      type: entry.type as ValidateTargetsResponse["targets"][number]["type"],
      id: entry.id,
      displayName: "x",
      allowed: entry.allowed,
      canSend: entry.allowed,
      canReadHistory: entry.canReadHistory ?? entry.allowed,
      allowedAudiences: ["STUDENT"],
      denialCode: entry.allowed ? null : "ANNOUNCEMENT_ACCESS_DENIED",
    })),
  };
}

function wrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function Wrapper({ children }: PropsWithChildren) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

const sessionTargets = [classSessionTarget({ classSessionId: "sess-1", courseName: "Khóa A" })];
const person = (id: string) => ({ personId: id, fullName: `HV ${id}`, personCode: `C${id}` });

beforeEach(() => {
  jest.clearAllMocks();
  mockPermissions = ["ANNOUNCEMENT_SEND_ASSIGNED"];
  mockScopeKey = "t=tenant-1:u=user-1:p=person-1:perm=sig";
  api.getCapabilities.mockResolvedValue(capabilities());
  useAnnouncementComposerStore.getState().end();
});

describe("useAnnouncementAction (permission/capability gating)", () => {
  it("never validates nor shows the action without a send permission", async () => {
    mockPermissions = [];
    const { result } = await renderHook(
      () => useAnnouncementAction({ sourceScreen: "t", targets: sessionTargets }),
      { wrapper: wrapper() },
    );
    await act(async () => undefined);
    expect(result.current.canSend).toBe(false);
    expect(api.validateTargets).not.toHaveBeenCalled();
  });

  it("hides the action when the server denies the target", async () => {
    api.validateTargets.mockResolvedValue(
      validateResult([{ type: "CLASS_SESSION", id: "sess-1", allowed: false }]),
    );
    const { result } = await renderHook(
      () => useAnnouncementAction({ sourceScreen: "t", targets: sessionTargets }),
      { wrapper: wrapper() },
    );
    await waitFor(() => expect(api.validateTargets).toHaveBeenCalledTimes(1));
    expect(result.current.canSend).toBe(false);
  });

  it("opens a locked CLASS_SESSION composer when allowed (one batched call)", async () => {
    api.validateTargets.mockResolvedValue(
      validateResult([{ type: "CLASS_SESSION", id: "sess-1", allowed: true }]),
    );
    const { result } = await renderHook(
      () => useAnnouncementAction({ sourceScreen: "class-session-detail", targets: sessionTargets }),
      { wrapper: wrapper() },
    );
    await waitFor(() => expect(result.current.canSend).toBe(true));
    expect(api.validateTargets).toHaveBeenCalledTimes(1);
    expect(api.validateTargets.mock.calls[0][0]).toEqual([{ type: "CLASS_SESSION", id: "sess-1" }]);
    await act(async () => result.current.open());
    const session = useAnnouncementComposerStore.getState().session;
    expect(session?.context.mode).toBe("CONTEXTUAL");
    expect(session?.context.lockTargets).toBe(true);
    expect(session?.draft.targets).toEqual(sessionTargets);
  });

  it("does not validate while disabled", async () => {
    const { result } = await renderHook(
      () => useAnnouncementAction({ sourceScreen: "t", targets: [], enabled: false }),
      { wrapper: wrapper() },
    );
    await act(async () => undefined);
    expect(result.current.canSend).toBe(false);
    expect(api.validateTargets).not.toHaveBeenCalled();
  });
});

describe("useCourseAnnouncementScopes", () => {
  const target = courseTarget({ courseId: "course-1", courseName: "Khóa A" });

  it("gives an assigned-only user no COURSE scope", async () => {
    api.getCapabilities.mockResolvedValue(
      capabilities({ allowedTargetTypes: ["COURSE_SCHEDULE", "CLASS_SESSION", "PERSON"] }),
    );
    api.validateTargets.mockResolvedValue(
      validateResult([{ type: "COURSE", id: "course-1", allowed: false }]),
    );
    const { result } = await renderHook(() => useCourseAnnouncementScopes(target), { wrapper: wrapper() });
    await waitFor(() =>
      expect(result.current.scopes).toEqual(["COURSE_SCHEDULE", "CLASS_SESSION"]),
    );
  });

  it("offers COURSE only when the course validated", async () => {
    mockPermissions = ["ANNOUNCEMENT_SEND_TENANT"];
    api.validateTargets.mockResolvedValue(
      validateResult([{ type: "COURSE", id: "course-1", allowed: true }]),
    );
    const { result } = await renderHook(() => useCourseAnnouncementScopes(target), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.scopes).toContain("COURSE"));
  });
});

describe("useAnnouncementHistoryAccess", () => {
  const ref = { type: "BRANCH" as const, id: "5" };

  it("allows READ_ALL holders without a validate call", async () => {
    mockPermissions = ["ANNOUNCEMENT_READ_ALL"];
    const { result } = await renderHook(() => useAnnouncementHistoryAccess(ref), { wrapper: wrapper() });
    await waitFor(() => expect(result.current).toBe(true));
    expect(api.validateTargets).not.toHaveBeenCalled();
  });

  it("follows the per-target canReadHistory flag for senders", async () => {
    api.validateTargets.mockResolvedValue(
      validateResult([{ type: "BRANCH", id: "5", allowed: true, canReadHistory: false }]),
    );
    const { result } = await renderHook(() => useAnnouncementHistoryAccess(ref), { wrapper: wrapper() });
    await waitFor(() => expect(api.validateTargets).toHaveBeenCalled());
    expect(result.current).toBe(false);
  });

  it("is hidden without announcement permissions", async () => {
    mockPermissions = [];
    const { result } = await renderHook(() => useAnnouncementHistoryAccess(ref), { wrapper: wrapper() });
    await act(async () => undefined);
    expect(result.current).toBe(false);
  });
});

describe("usePersonAnnouncementSelection", () => {
  it("caps the selection at maxTargets and informs the user", async () => {
    const { result } = await renderHook(() => usePersonAnnouncementSelection("student-list"), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.canSelect).toBe(true));
    await act(async () => result.current.start());
    await act(async () => result.current.toggle(person("a")));
    await act(async () => result.current.toggle(person("b")));
    await act(async () => result.current.toggle(person("c")));
    expect(result.current.ids).toEqual(["a", "b"]);
    expect(mockToastShow).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining("tối đa 2") }),
    );
  });

  it("is unavailable when PERSON is not an allowed target type", async () => {
    api.getCapabilities.mockResolvedValue(capabilities({ allowedTargetTypes: ["COURSE_SCHEDULE"] }));
    const { result } = await renderHook(() => usePersonAnnouncementSelection("student-list"), { wrapper: wrapper() });
    await act(async () => undefined);
    expect(result.current.canSelect).toBe(false);
  });

  it("opens a locked PERSON composer (personId) once validated", async () => {
    api.validateTargets.mockResolvedValue(validateResult([{ type: "PERSON", id: "a", allowed: true }]));
    const { result } = await renderHook(() => usePersonAnnouncementSelection("student-list"), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.canSelect).toBe(true));
    await act(async () => result.current.start());
    await act(async () => result.current.toggle(person("a")));
    await waitFor(() => expect(api.validateTargets).toHaveBeenCalled());
    await waitFor(() => expect(result.current.sendDisabled).toBe(false));
    await act(async () => result.current.send());
    const session = useAnnouncementComposerStore.getState().session;
    expect(session?.draft.targets.map((t) => [t.type, t.id])).toEqual([["PERSON", "a"]]);
    expect(session?.context.lockTargets).toBe(true);
  });

  it("refuses to open the composer when a selected person is denied", async () => {
    api.validateTargets.mockResolvedValue(validateResult([{ type: "PERSON", id: "a", allowed: false }]));
    const { result } = await renderHook(() => usePersonAnnouncementSelection("student-list"), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.canSelect).toBe(true));
    await act(async () => result.current.start());
    await act(async () => result.current.toggle(person("a")));
    await waitFor(() => expect(result.current.sendDisabled).toBe(false));
    await act(async () => result.current.send());
    expect(useAnnouncementComposerStore.getState().session).toBeNull();
    expect(mockToastShow).toHaveBeenCalled();
  });

  it("drops the selection when the tenant/context scope changes", async () => {
    const { result, rerender } = await renderHook(() => usePersonAnnouncementSelection("student-list"), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.canSelect).toBe(true));
    await act(async () => result.current.start());
    await act(async () => result.current.toggle(person("a")));
    expect(result.current.ids).toEqual(["a"]);
    mockScopeKey = "t=tenant-2:u=user-1:p=person-9:perm=sig";
    await rerender({});
    expect(result.current.ids).toEqual([]);
    expect(result.current.selecting).toBe(false);
  });
});
