import { branchTarget } from "./announcementContextTargets";
import { buildPostUpdateSuggestion, diffFields } from "./postUpdateSuggestion";

describe("postUpdateSuggestion", () => {
  it("keeps only changed fields", () => {
    const changes = diffFields([
      { label: "Tên", before: "A", after: "B" },
      { label: "Địa chỉ", before: "X", after: "X" },
      { label: "Hotline", before: null, after: "" },
    ]);
    expect(changes).toEqual([{ label: "Tên", before: "A", after: "B" }]);
  });

  it("returns null when nothing changed", () => {
    expect(
      buildPostUpdateSuggestion({
        sourceScreen: "x",
        entityLabel: "cơ sở",
        entityName: "CS1",
        target: branchTarget({ branchId: 1 }),
        changes: [],
      }),
    ).toBeNull();
  });

  it("prefills title/body from before and after and passes the target", () => {
    const target = branchTarget({ branchId: 7, name: "CS7" });
    const suggestion = buildPostUpdateSuggestion({
      sourceScreen: "branch-detail",
      entityLabel: "cơ sở",
      entityName: "CS7",
      target,
      changes: diffFields([{ label: "Địa chỉ", before: "Cũ", after: "Mới" }]),
    });
    expect(suggestion?.target).toBe(target);
    expect(suggestion?.title).toBe("Cập nhật cơ sở CS7");
    expect(suggestion?.body).toContain("Địa chỉ: Cũ → Mới");
  });

  it("clips to the backend limits", () => {
    const long = "x".repeat(2000);
    const suggestion = buildPostUpdateSuggestion({
      sourceScreen: "x",
      entityLabel: "khóa học",
      entityName: long,
      target: branchTarget({ branchId: 1 }),
      changes: diffFields([{ label: "a", before: "1", after: long }]),
    });
    expect(suggestion?.title.length).toBeLessThanOrEqual(150);
    expect(suggestion?.body.length).toBeLessThanOrEqual(1000);
  });
});
