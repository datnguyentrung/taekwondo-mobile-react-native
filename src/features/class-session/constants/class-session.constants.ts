import { Colors } from "@/theme";

export type SessionStatus =
  | "ACTIVE" // Đang diễn ra
  | "CANCELLED" // Đã hủy
  | "COMPLETED" // Đã hoàn thành
  | "SCHEDULED" // Đã lên lịch
  | "POSTPONED" // Đã hoãn
  | "TERMINATED"; // Đã chấm dứt / Hủy bỏ

export const SessionStatusLabel: Record<SessionStatus, string> = {
  ACTIVE: "Đang diễn ra",
  CANCELLED: "Đã hủy",
  COMPLETED: "Đã hoàn thành",
  SCHEDULED: "Đã lên lịch",
  POSTPONED: "Đã hoãn",
  TERMINATED: "Đã chấm dứt",
};

/** Status legend colors (Figma "Quy ước màu trạng thái"). */
export const SessionStatusColor: Record<SessionStatus, string> = {
  SCHEDULED: Colors.light.info,
  ACTIVE: Colors.light.warning,
  COMPLETED: Colors.light.success,
  TERMINATED: "#64748B",
  CANCELLED: Colors.light.error,
  POSTPONED: "#9333EA",
};

export type BookingSource = "RECURRING" | "MAKEUP" | "ADMIN";

export const BookingSourceValues = [
  "RECURRING",
  "MAKEUP",
  "ADMIN",
] as const satisfies readonly BookingSource[];

export const BookingSourceLabel: Record<BookingSource, string> = {
  RECURRING: "Đặt lịch cố định",
  MAKEUP: "Đặt lịch học bù",
  ADMIN: "Quản trị viên",
};

export type BookingStatus = "RESERVED" | "CANCELLED" | "SETTLED";

export const BookingStatusValues = [
  "RESERVED",
  "CANCELLED",
  "SETTLED",
] as const satisfies readonly BookingStatus[];

export const BookingStatusLabel: Record<BookingStatus, string> = {
  RESERVED: "Đã đặt",
  CANCELLED: "Đã hủy",
  SETTLED: "Đã chốt",
};
