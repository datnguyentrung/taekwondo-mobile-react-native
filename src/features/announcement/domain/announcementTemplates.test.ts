import {
  ANNOUNCEMENT_TEMPLATES,
  applyTemplate,
  buildTemplateVariables,
  getTemplate,
  listPlaceholders,
} from "./announcementTemplates";

describe("announcement templates", () => {
  it("ships the ten local templates", () => {
    expect(ANNOUNCEMENT_TEMPLATES.map((item) => item.label)).toEqual([
      "Thông báo chung",
      "Đổi giờ tập",
      "Đổi địa điểm",
      "Nghỉ đột xuất",
      "Dụng cụ",
      "Võ phục",
      "Lên đai",
      "Sự kiện",
      "Nghỉ lễ",
      "Đưa đón",
    ]);
    expect(new Set(ANNOUNCEMENT_TEMPLATES.map((item) => item.id)).size).toBe(10);
  });

  it("derives variables from a locked class-session target", () => {
    const vars = buildTemplateVariables([
      {
        type: "CLASS_SESSION",
        id: "s1",
        displayName: "Buổi tối thứ 4",
        meta: {
          courseName: "Taekwondo cơ bản",
          sessionDate: "2026-12-23",
          startTime: "18:00",
          endTime: "19:00",
          branchName: "Cơ sở 1",
        },
      },
    ]);
    expect(vars).toMatchObject({
      ten_lop: "Taekwondo cơ bản",
      ngay: "23/12/2026",
      gio: "18:00-19:00",
      dia_diem: "Cơ sở 1",
    });
  });

  it("resolves known variables and reports the unresolved ones", () => {
    const template = getTemplate("sudden-off");
    expect(template).not.toBeNull();
    const applied = applyTemplate(template!, {
      ten_lop: "Lớp A",
      ngay: "23/12/2026",
      gio: "18:00-19:00",
    });
    expect(applied.title).toBe("Thông báo nghỉ buổi tập Lớp A");
    expect(applied.body).toContain("23/12/2026");
    expect(applied.unresolved).toEqual(["ly_do"]);
  });

  it("lists distinct placeholders", () => {
    expect(listPlaceholders("{{a}} và {{ b }} và {{a}}")).toEqual(["a", "b"]);
  });
});
