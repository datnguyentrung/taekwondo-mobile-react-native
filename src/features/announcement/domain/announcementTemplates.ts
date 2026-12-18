import type { AnnouncementSelectedTarget } from "./announcement.types";
import { formatIsoDate } from "./announcementTargets";

export type AnnouncementTemplate = {
  id: string;
  label: string;
  title: string;
  body: string;
};

const PLACEHOLDER = /\{\{\s*([a-z0-9_]+)\s*\}\}/g;

/** Local templates (no backend storage in this phase). */
export const ANNOUNCEMENT_TEMPLATES: readonly AnnouncementTemplate[] = [
  {
    id: "general",
    label: "Thông báo chung",
    title: "Thông báo từ trung tâm",
    body: "Kính gửi quý phụ huynh và các võ sinh,\n\n{{noi_dung}}\n\nTrân trọng.",
  },
  {
    id: "schedule-change",
    label: "Đổi giờ tập",
    title: "Thay đổi giờ tập {{ten_lop}}",
    body: "Buổi tập {{ten_lop}} ngày {{ngay}} được đổi từ {{gio}} sang {{gio_moi}}. Mong quý phụ huynh và các võ sinh sắp xếp thời gian.",
  },
  {
    id: "location-change",
    label: "Đổi địa điểm",
    title: "Thay đổi địa điểm tập {{ten_lop}}",
    body: "Buổi tập {{ten_lop}} ngày {{ngay}} lúc {{gio}} sẽ diễn ra tại {{dia_diem_moi}}. Mong quý phụ huynh lưu ý.",
  },
  {
    id: "sudden-off",
    label: "Nghỉ đột xuất",
    title: "Thông báo nghỉ buổi tập {{ten_lop}}",
    body: "Buổi tập {{ten_lop}} ngày {{ngay}} lúc {{gio}} nghỉ đột xuất do {{ly_do}}. Lịch học bù sẽ được thông báo sau.",
  },
  {
    id: "equipment",
    label: "Dụng cụ",
    title: "Nhắc chuẩn bị dụng cụ tập luyện",
    body: "Các võ sinh {{ten_lop}} vui lòng mang theo {{dung_cu}} cho buổi tập ngày {{ngay}}.",
  },
  {
    id: "uniform",
    label: "Võ phục",
    title: "Nhắc mặc võ phục đúng quy định",
    body: "Các võ sinh {{ten_lop}} vui lòng mặc võ phục đầy đủ, gọn gàng khi đến lớp ngày {{ngay}}.",
  },
  {
    id: "belt-exam",
    label: "Lên đai",
    title: "Thông báo thi lên đai",
    body: "Kỳ thi lên đai sẽ diễn ra vào ngày {{ngay}} lúc {{gio}} tại {{dia_diem}}. Các võ sinh đủ điều kiện vui lòng có mặt đúng giờ.",
  },
  {
    id: "event",
    label: "Sự kiện",
    title: "Thông báo sự kiện {{ten_su_kien}}",
    body: "Trung tâm tổ chức sự kiện {{ten_su_kien}} vào ngày {{ngay}} lúc {{gio}} tại {{dia_diem}}. Mời quý phụ huynh và các võ sinh tham gia.",
  },
  {
    id: "holiday",
    label: "Nghỉ lễ",
    title: "Thông báo nghỉ lễ {{ten_ky_nghi}}",
    body: "Trung tâm nghỉ lễ {{ten_ky_nghi}} từ ngày {{tu_ngay}} đến hết ngày {{den_ngay}}. Lịch tập sẽ trở lại bình thường sau kỳ nghỉ.",
  },
  {
    id: "pickup",
    label: "Đưa đón",
    title: "Thông báo đưa đón học viên",
    body: "Về việc đưa đón học viên lớp {{ten_lop}} ngày {{ngay}}: {{noi_dung}}. Quý phụ huynh vui lòng lưu ý.",
  },
];

export function getTemplate(id: string | null): AnnouncementTemplate | null {
  if (!id) return null;
  return ANNOUNCEMENT_TEMPLATES.find((template) => template.id === id) ?? null;
}

/** Variable values derivable from the locked/selected targets. */
export function buildTemplateVariables(
  targets: readonly AnnouncementSelectedTarget[],
): Record<string, string> {
  const vars: Record<string, string> = {};
  const first = targets[0];
  if (!first) return vars;

  if (targets.length === 1) {
    if (
      first.type === "COURSE" ||
      first.type === "COURSE_SCHEDULE" ||
      first.type === "CLASS_SCHEDULE"
    ) {
      vars.ten_lop = first.displayName;
    }
    if (first.type === "CLASS_SESSION") {
      vars.ten_lop = first.meta?.courseName || first.displayName;
    }
    if (first.type === "BRANCH") {
      vars.dia_diem = first.displayName;
    }
  }
  const meta = first.meta;
  if (meta && targets.length === 1) {
    if (meta.sessionDate) vars.ngay = formatIsoDate(meta.sessionDate);
    if (meta.startTime && meta.endTime) {
      vars.gio = `${meta.startTime}-${meta.endTime}`;
    } else if (meta.startTime) {
      vars.gio = meta.startTime;
    }
    const place = meta.branchAddress || meta.branchName;
    if (place && !vars.dia_diem) vars.dia_diem = place;
  }
  return vars;
}

export function listPlaceholders(text: string): string[] {
  const found = new Set<string>();
  for (const match of text.matchAll(PLACEHOLDER)) {
    found.add(match[1]);
  }
  return [...found];
}

export function resolvePlaceholders(
  text: string,
  vars: Readonly<Record<string, string>>,
): string {
  return text.replace(PLACEHOLDER, (whole, name: string) =>
    vars[name] !== undefined && vars[name] !== "" ? vars[name] : whole,
  );
}

export type AppliedTemplate = {
  title: string;
  body: string;
  /** Placeholder names still present in title/body. */
  unresolved: string[];
};

export function applyTemplate(
  template: AnnouncementTemplate,
  vars: Readonly<Record<string, string>>,
): AppliedTemplate {
  const title = resolvePlaceholders(template.title, vars);
  const body = resolvePlaceholders(template.body, vars);
  return {
    title,
    body,
    unresolved: listPlaceholders(`${title}\n${body}`),
  };
}

export function placeholderLabel(name: string): string {
  return `{{${name}}}`;
}
