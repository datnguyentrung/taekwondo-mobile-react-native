import {
  DRAFT_MAX_AGE_MS,
  PENDING_MAX_AGE_MS,
  announcementDraftStorage,
  buildDraftSlot,
  type StoredAnnouncementDraft,
} from "./announcementDraftStorage";

const mockStore = new Map<string, string>();

jest.mock("@/infrastructure/storage/keyValueStorage", () => ({
  keyValueStorage: {
    get: jest.fn((key: string) => Promise.resolve(mockStore.get(key) ?? null)),
    set: jest.fn((key: string, value: string) => {
      mockStore.set(key, value);
      return Promise.resolve();
    }),
    remove: jest.fn((key: string) => {
      mockStore.delete(key);
      return Promise.resolve();
    }),
  },
}));

const scope = { tenantId: "t1", userId: "u1", personId: "p1" };
const draft: StoredAnnouncementDraft = {
  targets: [{ type: "COURSE", id: "c1", displayName: "Khóa 1" }],
  audiences: ["STUDENT"],
  audiencesTouched: true,
  title: "Tiêu đề",
  body: "Nội dung",
  urgent: false,
  templateId: "general",
};

beforeEach(() => mockStore.clear());

describe("announcementDraftStorage", () => {
  it("round-trips a draft for the same scope and slot", async () => {
    await announcementDraftStorage.writeDraft(scope, "global", draft, 1000);
    expect(await announcementDraftStorage.readDraft(scope, "global", 2000)).toEqual(
      draft,
    );
  });

  it("isolates drafts by tenant, user and person", async () => {
    await announcementDraftStorage.writeDraft(scope, "global", draft);
    for (const other of [
      { ...scope, tenantId: "t2" },
      { ...scope, userId: "u2" },
      { ...scope, personId: "p2" },
      { ...scope, personId: null },
    ]) {
      expect(await announcementDraftStorage.readDraft(other, "global")).toBeNull();
    }
  });

  it("expires drafts after the TTL and removes them", async () => {
    await announcementDraftStorage.writeDraft(scope, "global", draft, 0);
    expect(
      await announcementDraftStorage.readDraft(scope, "global", DRAFT_MAX_AGE_MS + 1),
    ).toBeNull();
    expect(mockStore.size).toBe(0);
  });

  it("drops corrupted payloads", async () => {
    await announcementDraftStorage.writeDraft(scope, "global", draft);
    const key = [...mockStore.keys()][0];
    mockStore.set(key, "{not json");
    expect(await announcementDraftStorage.readDraft(scope, "global")).toBeNull();
    expect(mockStore.size).toBe(0);
  });

  it("stores the pending request id without any token", async () => {
    await announcementDraftStorage.writePending(scope, "global", {
      clientRequestId: "uuid-1",
      fingerprint: "fp",
      createdAt: 10,
      // @ts-expect-error tokens must never be persisted even if passed along
      previewToken: "secret-token",
    });
    const raw = [...mockStore.values()].join("");
    expect(raw).toContain("uuid-1");
    expect(raw).not.toContain("secret-token");
    expect(
      await announcementDraftStorage.readPending(scope, "global", 20),
    ).toMatchObject({ clientRequestId: "uuid-1", fingerprint: "fp" });
    expect(
      await announcementDraftStorage.readPending(scope, "global", PENDING_MAX_AGE_MS + 11),
    ).toBeNull();
  });

  it("clears draft and pending independently", async () => {
    await announcementDraftStorage.writeDraft(scope, "global", draft);
    await announcementDraftStorage.writePending(scope, "global", {
      clientRequestId: "uuid-1",
      fingerprint: "fp",
      createdAt: Date.now(),
    });
    await announcementDraftStorage.clearDraft(scope, "global");
    expect(await announcementDraftStorage.readDraft(scope, "global")).toBeNull();
    expect(await announcementDraftStorage.readPending(scope, "global")).not.toBeNull();
    await announcementDraftStorage.clearPending(scope, "global");
    expect(await announcementDraftStorage.readPending(scope, "global")).toBeNull();
  });

  it("uses distinct slots for global and contextual composers", () => {
    expect(buildDraftSlot("notifications", [])).toBe("global");
    expect(buildDraftSlot("session", ["CLASS_SESSION:b", "CLASS_SESSION:a"])).toBe(
      "ctx:session:CLASS_SESSION:a|CLASS_SESSION:b",
    );
  });
});
