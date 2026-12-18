import { capIds, pruneSelection, toggleSelection } from "./announcementSelection";

describe("announcementSelection", () => {
  it("adds and removes ids", () => {
    const added = toggleSelection(["a"], "b", 3);
    expect(added.ids).toEqual(["a", "b"]);
    expect(toggleSelection(added.ids, "a", 3).ids).toEqual(["b"]);
  });

  it("refuses to exceed the limit", () => {
    const result = toggleSelection(["a", "b"], "c", 2);
    expect(result.rejected).toBe("LIMIT_EXCEEDED");
    expect(result.ids).toEqual(["a", "b"]);
  });

  it("still allows deselecting at the limit", () => {
    expect(toggleSelection(["a", "b"], "a", 2).ids).toEqual(["b"]);
  });

  it("prunes ids that are no longer selectable", () => {
    expect(pruneSelection(["a", "b", "c"], new Set(["b"]))).toEqual(["b"]);
  });

  it("caps and de-duplicates ids", () => {
    expect(capIds(["a", "a", "b", "c"], 2)).toEqual(["a", "b"]);
    expect(capIds(["a"], 0)).toEqual([]);
  });
});
