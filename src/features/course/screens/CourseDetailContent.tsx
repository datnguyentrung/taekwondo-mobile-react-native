import { useState, type ReactNode } from "react";
import { StyleSheet } from "react-native";
import { Calendar, User, Users } from "reicon-react-native";

import type { CourseScheduleView } from "@/features/course/domain/course.types";
import type { CourseView } from "@/features/student-commerce/types";
import { CourseScheduleDetailWindow } from "@/features/course/components/CourseScheduleDetailWindow";
import { NavigationMenu, NavigationMenuItem } from "@/shared/ui/NavigationMenu";
import { CourseInformationSection } from "../components/CourseInformationSection";

export function CourseDetailContent({
  course,
  topContent,
  onOpenCoaches,
  onOpenAssistants,
  onOpenStudents,
  onOpenSchedules,
  onEditSchedule,
  onToggleScheduleStatus,
  onDeleteSchedule,
  onCancelScheduleDelete,
  scheduleDeletePending = false,
  scheduleActionPending = false,
}: {
  course: CourseView;
  topContent?: ReactNode;
  onOpenCoaches: () => void;
  onOpenAssistants: () => void;
  onOpenStudents: () => void;
  onOpenSchedules?: (sessionType?: CourseScheduleView["sessionType"]) => void;
  onEditSchedule?: (schedule: CourseScheduleView) => void;
  onToggleScheduleStatus?: (schedule: CourseScheduleView) => void;
  onDeleteSchedule?: (schedule: CourseScheduleView) => Promise<boolean>;
  onCancelScheduleDelete?: () => void;
  scheduleDeletePending?: boolean;
  scheduleActionPending?: boolean;
}) {
  const [selectedSchedule, setSelectedSchedule] =
    useState<CourseScheduleView>();

  const enrolled = course.enrolledStudentCount ?? 0;
  const scheduleCount = course.schedules.length;

  return (
    <>
      {topContent}

      <CourseInformationSection
        courseName={course.courseName}
        statusLabel={course.statusLabel}
        levelLabel={course.levelLabel}
        capacity={course.capacity ?? 0}
        enrolled={course.enrolledStudentCount ?? 0}
      />

      <NavigationMenu style={styles.navigationMenu}>
        {onOpenSchedules ? (
          <NavigationMenuItem
            icon={<Calendar />}
            title="Lịch học"
            count={scheduleCount}
            subtitle="Xem lịch học bắt buộc và tiêu chuẩn"
            accessibilityLabel="Xem danh sách lịch học"
            onPress={() => onOpenSchedules()}
          />
        ) : null}
        <NavigationMenuItem
          icon={<User />}
          title="Huấn luyện viên"
          subtitle="Xem danh sách huấn luyện viên"
          accessibilityLabel="Xem danh sách huấn luyện viên"
          onPress={onOpenCoaches}
        />
        <NavigationMenuItem
          icon={<User />}
          title="Trợ giảng"
          subtitle="Xem danh sách trợ giảng"
          accessibilityLabel="Xem danh sách trợ giảng"
          onPress={onOpenAssistants}
        />
        <NavigationMenuItem
          icon={<Users />}
          title="Học viên"
          count={enrolled}
          subtitle={`${enrolled} học viên chính thức`}
          accessibilityLabel="Xem danh sách học viên"
          onPress={onOpenStudents}
        />
      </NavigationMenu>

      <CourseScheduleDetailWindow
        schedule={selectedSchedule}
        onClose={() => setSelectedSchedule(undefined)}
        onEdit={onEditSchedule}
        onToggleStatus={onToggleScheduleStatus}
        onDelete={onDeleteSchedule}
        onCancelDelete={onCancelScheduleDelete}
        deleting={scheduleDeletePending}
        actionPending={scheduleActionPending}
      />
    </>
  );
}

const styles = StyleSheet.create({
  navigationMenu: {
    marginTop: 0,
  },
});
