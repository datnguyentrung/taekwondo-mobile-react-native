import {
  CourseLevelLabel,
  CourseLevelValues,
  type CourseLevel,
} from "../constants/course.constants";
import type { CourseCatalogTab, CourseView } from "../domain/course.types";
import { filterCoursesByCatalogTab } from "@/features/student-commerce/utils/studentCommerceUtils";
import { Colors } from "@/theme";

export const COURSE_CATALOG_TABS: { value: CourseCatalogTab; label: string }[] =
  [
    { value: "registration", label: "Dự kiến" },
    { value: "active", label: "Đang mở" },
    { value: "ended", label: "Đã kết thúc" },
  ];

export function getCourseSearchPlaceholder(tab: CourseCatalogTab) {
  return tab === "registration"
    ? "Tên khóa học, cơ sở..."
    : "Tên khóa học, HLV...";
}

export function getCoursesForCatalogTab(
  courses: CourseView[],
  tab: CourseCatalogTab,
) {
  return filterCoursesByCatalogTab(courses, tab);
}

export interface CourseLevelGroup {
  key: string;
  title: string;
  accentColor: string;
  courses: CourseView[];
}

const LEVEL_ACCENT_COLOR: Record<CourseLevel, string> = {
  BASIC: "#A6861E",
  ADVANCED: "#1D6FD8",
  EXPERT: Colors.light.primary,
};

const BRANCH_PREFIX = "Cơ sở ";

export function formatCourseBranchSummary(course: CourseView): string {
  const uniqueBranches: string[] = [];
  for (const schedule of course.schedules) {
    const trimmed = schedule.branchName.trim();
    if (trimmed && !uniqueBranches.includes(trimmed)) {
      uniqueBranches.push(trimmed);
    }
  }

  if (uniqueBranches.length === 0) {
    return course.statusLabel;
  }
  if (uniqueBranches.length === 1) {
    return uniqueBranches[0];
  }

  const [first, ...rest] = uniqueBranches;
  if (first.startsWith(BRANCH_PREFIX)) {
    const compactedRest = rest.map((name) =>
      name.startsWith(BRANCH_PREFIX) ? name.slice(BRANCH_PREFIX.length) : name,
    );
    return `${first}, ${compactedRest.join(", ")}`;
  }

  return uniqueBranches.join(", ");
}

export function groupCoursesByLevel(courses: CourseView[]): CourseLevelGroup[] {
  const byLabel = new Map<string, CourseView[]>();
  for (const course of courses) {
    const label = course.levelLabel?.trim() || CourseLevelLabel.BASIC;
    const bucket = byLabel.get(label);
    if (bucket) {
      bucket.push(course);
    } else {
      byLabel.set(label, [course]);
    }
  }

  const groups: CourseLevelGroup[] = [];
  for (const level of CourseLevelValues) {
    const label = CourseLevelLabel[level];
    const bucket = byLabel.get(label);
    if (bucket && bucket.length > 0) {
      groups.push({
        key: level,
        title: label.toUpperCase(),
        accentColor: LEVEL_ACCENT_COLOR[level],
        courses: bucket,
      });
      byLabel.delete(label);
    }
  }

  for (const [label, bucket] of byLabel.entries()) {
    if (bucket.length > 0) {
      groups.push({
        key: label,
        title: label.toUpperCase(),
        accentColor: Colors.light.textSecondary,
        courses: bucket,
      });
    }
  }

  return groups;
}
