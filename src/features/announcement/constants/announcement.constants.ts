import { Permission, type PermissionValue } from "@/features/authorization";

export const ANNOUNCEMENT_SEND_PERMISSIONS: readonly PermissionValue[] = [
  Permission.ANNOUNCEMENT_SEND_TENANT,
  Permission.ANNOUNCEMENT_SEND_ASSIGNED,
];

export const ANNOUNCEMENT_READ_PERMISSIONS: readonly PermissionValue[] = [
  Permission.ANNOUNCEMENT_READ_ALL,
  Permission.ANNOUNCEMENT_READ_ASSIGNED,
  Permission.ANNOUNCEMENT_SEND_TENANT,
  Permission.ANNOUNCEMENT_SEND_ASSIGNED,
];

export const ANNOUNCEMENT_ANY_PERMISSIONS: readonly PermissionValue[] = [
  ...ANNOUNCEMENT_SEND_PERMISSIONS,
  Permission.ANNOUNCEMENT_READ_ALL,
  Permission.ANNOUNCEMENT_READ_ASSIGNED,
];
