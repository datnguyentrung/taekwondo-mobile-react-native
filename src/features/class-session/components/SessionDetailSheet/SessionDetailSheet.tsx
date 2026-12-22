import { StyleSheet, View } from "react-native";
import { Bullhorn } from "reicon-react-native";

import { isLeaveRequestExpired } from "@/features/leave-request/domain/leaveDeadline";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors } from "@/theme";
import type { ClassSessionCalendarResponse } from "../../api/class-session.dto";
import { SessionStatusLabel } from "../../constants/class-session.constants";

export interface SessionDetailSheetProps {
  session: ClassSessionCalendarResponse | null;
  visible: boolean;
  onClose: () => void;
  canEvaluate?: boolean;
  canRequestLeave?: boolean;
  onRequestLeave?: (session: ClassSessionCalendarResponse) => void;
  onExpiredLeavePress?: (session: ClassSessionCalendarResponse) => void;
  onEvaluate?: (session: ClassSessionCalendarResponse) => void;
  onViewCourseDetail?: (session: ClassSessionCalendarResponse) => void;
  onViewDetail?: (session: ClassSessionCalendarResponse) => void;
  onNotify?: (session: ClassSessionCalendarResponse) => void;
  /** Show the "Gửi thông báo" action. Host decides from announcement access. */
  canNotify?: boolean;
  /** Optional custom footer to replace the default session actions. */
  customFooter?: React.ReactNode;
  /** Optional end date for multi-day/recurring schedules (`null` = open-ended). */
  endDate?: string | null;
}

function formatDateDisplay(dateStr?: string): string {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
}

function formatTimeDisplay(timeStr?: string): string {
  if (!timeStr) return "";
  const parts = timeStr.split(":");
  if (parts.length >= 2) {
    return `${parts[0]}:${parts[1]}`;
  }
  return timeStr;
}

export function SessionDetailSheet({
  session,
  visible,
  onClose,
  onEvaluate,
  canEvaluate = false,
  canRequestLeave = false,
  onRequestLeave,
  onExpiredLeavePress,
  onViewCourseDetail,
  onViewDetail,
  onNotify,
  canNotify = false,
  customFooter,
  endDate,
  isReadOnly = false,
}: SessionDetailSheetProps & { isReadOnly?: boolean }) {
  if (!session) return null;

  const dateFormatted = formatDateDisplay(session.sessionDate);
  const startFull = `${formatTimeDisplay(session.startTime)} ${dateFormatted}`;
  const endFull =
    endDate === null
      ? "Chưa có"
      : endDate
        ? `${formatTimeDisplay(session.endTime)} ${formatDateDisplay(endDate)}`.trim()
        : `${formatTimeDisplay(session.endTime)} ${dateFormatted}`;
  const coachName = session.primaryCoach?.fullName
    ? `${session.primaryCoach.fullName}`
    : "Chưa phân công";

  const isLeaveExpired = isLeaveRequestExpired(session.sessionDate);
  const classCode = session.courseId || session.classSessionId;

  const closeAfterNavigation = () => {
    setTimeout(onClose, 180);
  };

  const actions = [
    {
      key: "view-course",
      label: "Xem chi tiết",
      variant: "outline" as const,
      flex: 1,
      style: { minWidth: 100 },
      onPress: () => {
        onViewCourseDetail?.(session);
        closeAfterNavigation();
      },
    },
    ...(canEvaluate
      ? [
          {
            key: "evaluate",
            label: "Đánh giá",
            variant: "primary" as const,
            flex: 1,
            style: { minWidth: 100 },
            onPress: () => {
              (onEvaluate ?? onViewDetail)?.(session);
              closeAfterNavigation();
            },
          },
        ]
      : []),
    // ...(canRequestLeave
    //   ? [
    //       {
    //         key: "request-leave",
    //         label: "Xin nghỉ phép",
    //         requiresNetwork: true,
    //         disabled: isReadOnly,
    //         variant: isLeaveExpired ? ("ghost" as const) : ("primary" as const),
    //         flex: 1,
    //         style: isLeaveExpired
    //           ? {
    //               minWidth: 100,
    //               backgroundColor: Colors.light.backgroundSelected,
    //               borderWidth: 0,
    //             }
    //           : { minWidth: 100 },
    //         textStyle: isLeaveExpired ? { color: Colors.light.textSecondary } : undefined,
    //         onPress: () => {
    //           if (isLeaveExpired) {
    //             onExpiredLeavePress?.(session);
    //             return;
    //           }
    //           onRequestLeave?.(session);
    //           closeAfterNavigation();
    //         },
    //       },
    //     ]
    //   : []),
    ...(canNotify && onNotify
      ? [
          {
            key: "notify",
            label: "",
            icon: <Bullhorn color={Colors.light.primary} size={22} />,
            variant: "ghost" as const,
            accessibilityLabel: "Gửi thông báo",
            flex: 0,
            style: {
              width: 44,
              minWidth: 44,
              paddingHorizontal: 0,
              backgroundColor: "transparent",
              borderWidth: 0,
            },
            onPress: () => {
              onNotify(session);
              closeAfterNavigation();
            },
          },
        ]
      : []),
  ];

  return (
    <BottomSheetWindow
      visible={visible}
      title="Chi tiết lịch"
      // heightRatio={0.6}
      accessibilityLabel="Cửa sổ chi tiết lịch"
      contentPaddingHorizontal={false}
      onClose={onClose}
      footer={
        customFooter ?? (
          <FloatingActionBar
            placement="sheet"
            actions={actions}
            contentStyle={{ flexWrap: "wrap" }}
          />
        )
      }
    >
      <View style={styles.content}>
        {/* Row: Loại sự kiện */}
        <View style={styles.row}>
          <ThemedText style={styles.label}>Loại sự kiện</ThemedText>
          <View style={styles.eventTypeContainer}>
            <View style={styles.eventDot} />
            <ThemedText style={styles.eventTypeText}>
              {SessionStatusLabel[session.status] || "Lịch học"}
            </ThemedText>
          </View>
        </View>

        {/* Row: Tên học phần */}
        <View style={styles.row}>
          <ThemedText style={styles.label}>Tên học phần</ThemedText>
          <View style={styles.valueWrapper}>
            <ThemedText style={styles.value}>{session.courseName}</ThemedText>
          </View>
        </View>

        {/* Row: Thời gian bắt đầu */}
        <View style={styles.row}>
          <ThemedText style={styles.label}>Thời gian bắt đầu</ThemedText>
          <View style={styles.valueWrapper}>
            <ThemedText style={styles.value}>{startFull}</ThemedText>
          </View>
        </View>

        {/* Row: Thời gian kết thúc */}
        <View style={styles.row}>
          <ThemedText style={styles.label}>Thời gian kết thúc</ThemedText>
          <View style={styles.valueWrapper}>
            <ThemedText style={styles.value}>{endFull}</ThemedText>
          </View>
        </View>

        {/* Row: Cơ sở */}
        {session.branch?.name ? (
          <View style={styles.row}>
            <ThemedText style={styles.label}>Cơ sở</ThemedText>
            <View style={styles.valueWrapper}>
              <ThemedText style={styles.value}>
                {session.branch.name}
              </ThemedText>
            </View>
          </View>
        ) : null}

        {/* Row: Địa chỉ */}
        {session.branch?.address ? (
          <View style={styles.row}>
            <ThemedText style={styles.label}>Địa chỉ</ThemedText>
            <View style={styles.valueWrapper}>
              <ThemedText style={styles.value}>
                {session.branch.address}
              </ThemedText>
            </View>
          </View>
        ) : null}

        {/* Row: Giảng viên / HLV */}
        <View style={[styles.row, styles.lastRow]}>
          <ThemedText style={styles.label}>Giảng viên</ThemedText>
          <View style={styles.valueWrapper}>
            <ThemedText style={styles.value}>{coachName}</ThemedText>
          </View>
        </View>
      </View>
    </BottomSheetWindow>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 8,
    paddingTop: 4,
    paddingBottom: 24,
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingVertical: 13,
    paddingHorizontal: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.light.divider,
    gap: 16,
  },
  lastRow: {
    borderBottomWidth: 0,
  },
  label: {
    fontSize: 14.5,
    lineHeight: 22,
    color: Colors.light.textSecondary,
    fontWeight: "400",
    width: 130,
  },
  valueWrapper: {
    flex: 1,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  value: {
    fontSize: 14.5,
    lineHeight: 22,
    color: Colors.light.text,
    fontWeight: "600",
    textAlign: "right",
  },
  eventTypeContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingTop: 2,
  },
  eventDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: "#0891B2",
  },
  eventTypeText: {
    fontSize: 14.5,
    lineHeight: 20,
    color: "#0891B2",
    fontWeight: "600",
  },
});
