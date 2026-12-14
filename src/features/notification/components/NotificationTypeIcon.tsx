import { Bell, Calendar, Check, Clock, DocText, NoteText, Wallet, WifiOff } from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { Colors } from "@/theme";
import type { AppIconElement } from "@/theme/icons";

import type { NotificationType } from "../constants/notification.constants";

const notificationTypeIcon: Record<NotificationType, AppIconElement> = {
  SYSTEM: <Bell />,
  ATTENDANCE: <Check />,
  TUITION: <Wallet />,
  CLASS_SCHEDULE: <Calendar />,
  COACH_TIMESHEET: <Clock />,
  ANNOUNCEMENT: <NoteText />,
  CLASS_SESSION_REPORT: <DocText />,
  DEVICE_ALERT: <WifiOff />,
  FINANCE: <Wallet />,
  CRM: <NoteText />,
  MARKETING: <DocText />,
  STAFF_ASSIGNMENT: <Calendar />,
  BELT_EXAM: <Check />,
  SECURITY: <Bell />,
};

export type NotificationTypeIconProps = {
  type: NotificationType | string;
  size?: number;
  color?: string;
};

export function NotificationTypeIcon({
  type,
  size = 22,
  color = Colors.light.primary,
}: NotificationTypeIconProps) {
  const icon = notificationTypeIcon[type as NotificationType] ?? <Bell />;
  return <AppIcon icon={icon} size={size} color={color} />;
}
