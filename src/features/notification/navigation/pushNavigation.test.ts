import { Permission } from "@/features/authorization";

import { createPushTapQueue, decidePushTap } from "./pushNavigation";

const ctx = {
  activeTenantId: "tenant-1",
  permissions: [Permission.CLASS_SESSION_READ],
};

describe("decidePushTap", () => {
  it("opens the inbox detail by notificationRecipientId, never announcementId", () => {
    const decision = decidePushTap(
      {
        type: "ANNOUNCEMENT",
        notificationRecipientId: "rec-1",
        recipientId: "rec-other",
        announcementId: "ann-1",
        tenantId: "tenant-1",
      },
      ctx,
    );
    expect(decision).toEqual({
      kind: "navigate",
      href: "/(app)/notifications/rec-1",
      key: "rec-1",
    });
  });

  it("opens the inbox when the push row belongs to another person context", () => {
    const decision = decidePushTap(
      { type: "ANNOUNCEMENT", notificationRecipientId: "rec-1", contextPersonId: "kid-2" },
      { ...ctx, activePersonId: "kid-1" },
    );
    expect(decision).toMatchObject({ kind: "navigate", href: "/(app)/notifications" });
  });

  it("opens the detail when contextPersonId matches or is absent", () => {
    const same = decidePushTap(
      { type: "ANNOUNCEMENT", notificationRecipientId: "rec-1", contextPersonId: "kid-1" },
      { ...ctx, activePersonId: "kid-1" },
    );
    const absent = decidePushTap(
      { type: "ANNOUNCEMENT", notificationRecipientId: "rec-1" },
      { ...ctx, activePersonId: "kid-1" },
    );
    expect(same).toMatchObject({ href: "/(app)/notifications/rec-1" });
    expect(absent).toMatchObject({ href: "/(app)/notifications/rec-1" });
  });

  it("does not open another tenant's data", () => {
    const decision = decidePushTap(
      { type: "ANNOUNCEMENT", notificationRecipientId: "rec-1", tenantId: "tenant-2" },
      ctx,
    );
    expect(decision.kind).toBe("tenant-mismatch");
    expect(decision).toMatchObject({ href: "/(app)/notifications" });
  });

  it("falls back to the inbox when the recipient id is missing", () => {
    expect(decidePushTap({ type: "ANNOUNCEMENT" }, ctx)).toMatchObject({
      kind: "navigate",
      href: "/(app)/notifications",
    });
  });

  it("keeps reference routing for other pushes when permitted", () => {
    const decision = decidePushTap(
      { referenceType: "CLASS_SESSION", referenceId: "s-1" },
      ctx,
    );
    expect(decision).toMatchObject({ kind: "navigate", href: "/(app)/class-sessions/s-1" });
  });

  it("enforces tenant mismatch for non-announcement pushes", () => {
    const decision = decidePushTap(
      { referenceType: "CLASS_SESSION", referenceId: "s-1", tenantId: "tenant-2" },
      ctx,
    );
    expect(decision).toMatchObject({
      kind: "tenant-mismatch",
      href: "/(app)/notifications",
    });
  });

  it("enforces contextPersonId mismatch for non-announcement pushes", () => {
    const decision = decidePushTap(
      { referenceType: "CLASS_SESSION", referenceId: "s-1", contextPersonId: "kid-2" },
      { ...ctx, activePersonId: "kid-1" },
    );
    expect(decision).toMatchObject({
      kind: "navigate",
      href: "/(app)/notifications",
    });
  });

  it("falls back to inbox when user lacks destination route permission", () => {
    const decision = decidePushTap(
      { referenceType: "CLASS_SESSION", referenceId: "s-1" },
      { activeTenantId: "tenant-1", permissions: [] },
    );
    expect(decision).toMatchObject({
      kind: "navigate",
      href: "/(app)/notifications",
    });
  });

  it("ignores pushes it cannot route", () => {
    expect(decidePushTap({ type: "SOMETHING" }, ctx)).toEqual({ kind: "ignore" });
  });
});

describe("createPushTapQueue", () => {
  it("replays queued taps in order and empties", () => {
    const queue = createPushTapQueue(() => 1000);
    queue.enqueue({ notificationRecipientId: "a" });
    queue.enqueue({ notificationRecipientId: "b" });
    expect(queue.drain().map((d) => d.notificationRecipientId)).toEqual(["a", "b"]);
    expect(queue.drain()).toEqual([]);
  });

  it("de-duplicates by recipient id and bounds the size", () => {
    const queue = createPushTapQueue(() => 1000);
    queue.enqueue({ notificationRecipientId: "a" });
    queue.enqueue({ notificationRecipientId: "a" });
    expect(queue.size).toBe(1);
    for (let i = 0; i < 10; i += 1) queue.enqueue({ notificationRecipientId: `x${i}` });
    expect(queue.size).toBe(5);
  });

  it("drops expired taps", () => {
    let now = 0;
    const queue = createPushTapQueue(() => now);
    queue.enqueue({ notificationRecipientId: "old" });
    now = 6 * 60 * 1000;
    expect(queue.drain()).toEqual([]);
  });

  it("flags a second report of the same tap as duplicate", () => {
    let now = 0;
    const queue = createPushTapQueue(() => now);
    expect(queue.isDuplicate({ notificationRecipientId: "a" })).toBe(false);
    now = 1000;
    expect(queue.isDuplicate({ notificationRecipientId: "a" })).toBe(true);
    now = 10_000;
    expect(queue.isDuplicate({ notificationRecipientId: "a" })).toBe(false);
  });
});
