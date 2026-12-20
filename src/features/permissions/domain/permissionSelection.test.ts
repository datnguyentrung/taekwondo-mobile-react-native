import type { PermissionCatalogItem } from "../api/permission.dto";
import {
  applyCascadeRemove,
  filterAndGroupCatalog,
  isSelectionDirty,
  planPermissionToggle,
} from "./permissionSelection";

const makeItem = (
  overrides: Partial<PermissionCatalogItem> & { code: string; label: string },
): PermissionCatalogItem => ({
  permissionId: 1,
  model: "COURSE",
  action: "READ",
  category: "TRAINING",
  categoryLabel: "Đào tạo và lịch tập",
  categoryOrder: 1,
  modelLabel: "Khóa học",
  modelDescription: "Quản lý khóa học",
  modelOrder: 1,
  displayOrder: 1,
  classification: "BUSINESS",
  assignable: true,
  requires: [],
  ...overrides,
});

const SAMPLE_CATALOG: PermissionCatalogItem[] = [
  makeItem({
    permissionId: 1,
    code: "BRANCH_READ",
    model: "BRANCH",
    modelLabel: "Cơ sở",
    modelOrder: 1,
    displayOrder: 1,
    label: "Xem cơ sở",
  }),
  makeItem({
    permissionId: 2,
    code: "COURSE_READ",
    model: "COURSE",
    modelLabel: "Khóa học",
    modelOrder: 2,
    displayOrder: 1,
    label: "Xem khóa học",
  }),
  makeItem({
    permissionId: 3,
    code: "COURSE_UPDATE",
    model: "COURSE",
    modelLabel: "Khóa học",
    modelOrder: 2,
    displayOrder: 2,
    action: "UPDATE",
    label: "Cập nhật khóa học",
    requires: ["COURSE_READ"],
  }),
  makeItem({
    permissionId: 4,
    code: "CLASS_SESSION_CREATE",
    model: "CLASS_SESSION",
    modelLabel: "Buổi tập",
    modelOrder: 3,
    displayOrder: 1,
    action: "CREATE",
    label: "Tạo buổi tập",
    requires: ["COURSE_UPDATE", "BRANCH_READ"],
  }),
  makeItem({
    permissionId: 5,
    code: "TENANT_READ",
    model: "TENANT",
    modelLabel: "Hệ thống",
    category: "PLATFORM",
    categoryLabel: "Nền tảng",
    categoryOrder: 99,
    modelOrder: 1,
    displayOrder: 1,
    label: "Xem tenant",
    classification: "PLATFORM_ONLY",
    assignable: false,
  }),
  makeItem({
    permissionId: 6,
    code: "ROLE_SYSTEM_READ",
    model: "ROLE",
    modelLabel: "Vai trò",
    category: "ADMIN",
    categoryLabel: "Quản trị",
    categoryOrder: 2,
    modelOrder: 1,
    displayOrder: 1,
    label: "Xem vai trò hệ thống",
    requires: ["TENANT_READ"],
  }),
];

describe("permissionSelection", () => {
  it("auto-adds direct and transitive required permissions when toggling ON", () => {
    const plan = planPermissionToggle([], "CLASS_SESSION_CREATE", SAMPLE_CATALOG);

    expect(plan.blockedReason).toBeUndefined();
    expect(plan.dependentToRemove).toEqual([]);
    expect(plan.autoAdded.map((p) => p.code)).toEqual([
      "BRANCH_READ",
      "COURSE_READ",
      "COURSE_UPDATE",
    ]);
    expect(new Set(plan.next)).toEqual(
      new Set(["BRANCH_READ", "COURSE_READ", "COURSE_UPDATE", "CLASS_SESSION_CREATE"]),
    );
  });

  it("blocks toggling when target or a required dependency is non-assignable", () => {
    const directBlocked = planPermissionToggle([], "TENANT_READ", SAMPLE_CATALOG);
    expect(directBlocked.blockedReason).toBeTruthy();
    expect(directBlocked.next).toEqual([]);

    const depBlocked = planPermissionToggle([], "ROLE_SYSTEM_READ", SAMPLE_CATALOG);
    expect(depBlocked.blockedReason).toBeTruthy();
    expect(depBlocked.next).toEqual([]);
  });

  it("returns active dependents without mutating when unchecking a parent permission", () => {
    const current = ["BRANCH_READ", "COURSE_READ", "COURSE_UPDATE", "CLASS_SESSION_CREATE"];
    const plan = planPermissionToggle(current, "COURSE_READ", SAMPLE_CATALOG);

    expect(plan.next).toEqual(current);
    expect(plan.dependentToRemove.map((p) => p.code)).toEqual([
      "COURSE_UPDATE",
      "CLASS_SESSION_CREATE",
    ]);
  });

  it("cascade-removes target and all transitive dependents", () => {
    const current = ["BRANCH_READ", "COURSE_READ", "COURSE_UPDATE", "CLASS_SESSION_CREATE"];
    const next = applyCascadeRemove(current, "COURSE_READ", SAMPLE_CATALOG);

    expect(next).toEqual(["BRANCH_READ"]);
  });

  it("checks dirty state order-independently", () => {
    expect(isSelectionDirty(["A", "B"], ["B", "A"])).toBe(false);
    expect(isSelectionDirty(["A", "B"], ["A", "B", "C"])).toBe(true);
    expect(isSelectionDirty(["A", "B"], ["A"])).toBe(true);
  });

  it("filters with Vietnamese accent-insensitive search and sorts by Backend orders", () => {
    const groups = filterAndGroupCatalog(
      SAMPLE_CATALOG,
      ["COURSE_READ", "BRANCH_READ"],
      "khoa hoc",
    );

    expect(groups).toHaveLength(1);
    expect(groups[0].category).toBe("TRAINING");
    expect(groups[0].models).toHaveLength(1);
    expect(groups[0].models[0].model).toBe("COURSE");
    expect(groups[0].models[0].selectedCount).toBe(1);
    expect(groups[0].models[0].totalCount).toBe(2);
    expect(groups[0].models[0].items.map((i) => i.code)).toEqual([
      "COURSE_READ",
      "COURSE_UPDATE",
    ]);
  });
});
