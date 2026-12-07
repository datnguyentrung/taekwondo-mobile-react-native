/** Route families owned by each action in the Activities catalog. */
const routes: readonly [string, string][] = [
  ["/history", "attendance-history"],
  ["/courses", "course-list"],
  ["/account/courses", "course-list"],
  ["/account/course-registration", "course-list"],
  ["/students", "student-list"],
  ["/coaches", "coach-list"],
  ["/admin/roles", "role-permission-admin"],
  ["/admin/permissions", "role-permission-admin"],
  ["/admin/positions", "position-admin"],
  ["/admin/users", "user-admin"],
  ["/admin/leave-requests", "leave-request-review"],
  ["/branches", "branch-list"],
  ["/admin/devices", "device-management"],
  ["/tkd", "sparring"],
  ["/practice", "sparring"],
  ["/marketing/enrollment", "marketing-enrollment"],
  ["/marketing/leads", "marketing-enrollment"],
  ["/marketing/content", "marketing-content"],
  ["/marketing/social-accounts", "marketing-content"],
  ["/marketing/team", "marketing-team"],
  ["/marketing/staff", "marketing-team"],
  ["/marketing/groups", "marketing-team"],
  ["/marketing/settings", "marketing-settings"],
  ["/marketing", "marketing-overview"],
];

export function featureForPath(path: string, personType?: string): string | undefined {
  if ((path === "/students" || path.startsWith("/students/")) && personType === "coach") {
    return "coach-list";
  }
  return routes.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`))?.[1];
}
