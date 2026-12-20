import type { PermissionCatalogItem } from "../api/permission.dto";
import {
  groupAssignedPermissionsByCatalog,
  groupPermissions,
} from "./permissionViewModel";

describe("permissionViewModel", () => {
  it("groups permissions by model", () => {
    const permissions = [
      { permissionId: 1, code: "USER_READ", model: "USER", action: "READ" as const },
      { permissionId: 2, code: "ROLE_READ", model: "ROLE", action: "READ" as const },
    ];

    expect(Object.keys(groupPermissions(permissions))).toEqual(["USER", "ROLE"]);
  });

  it("groups assigned codes using catalog category and model metadata", () => {
    const catalog: PermissionCatalogItem[] = [
      {
        permissionId: 1,
        code: "COURSE_READ",
        model: "COURSE",
        action: "READ",
        label: "Xem khóa học",
        category: "TRAINING",
        categoryLabel: "Đào tạo",
        categoryOrder: 1,
        modelLabel: "Khóa học",
        modelOrder: 1,
        displayOrder: 1,
        classification: "BUSINESS",
        assignable: true,
        requires: [],
      },
    ];

    const grouped = groupAssignedPermissionsByCatalog(["COURSE_READ"], catalog);
    expect(grouped).toHaveLength(1);
    expect(grouped[0].categoryLabel).toBe("Đào tạo");
    expect(grouped[0].models[0].modelLabel).toBe("Khóa học");
    expect(grouped[0].models[0].items[0].label).toBe("Xem khóa học");
  });
});
