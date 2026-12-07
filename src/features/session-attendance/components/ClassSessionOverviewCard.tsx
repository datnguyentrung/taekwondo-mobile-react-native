import { Pressable, StyleSheet, View } from "react-native";
import { Calendar, ChevronRight, Clock, Home, Star, UserAdd, Users2 } from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, effects, radii } from "@/theme";
import type { ClassSessionEvaluationResponse } from "../api/session-attendance.dto";
import type { AttendanceProgressStats } from "../domain/attendanceProgress";
import { CourseLevelLabel } from "@/features/course/constants/course.constants";

export function ClassSessionOverviewCard({
  classSession,
  stats,
  trialCount = 0,
  onManageTrials,
}: {
  classSession: ClassSessionEvaluationResponse["classSession"];
  stats: AttendanceProgressStats;
  trialCount?: number;
  onManageTrials?: () => void;
}) {
  const branchName =
    classSession.course.classSchedule?.branch?.name ?? classSession.course.name;
  const location = classSession.course.classSchedule?.location;
  const locationName =
    location === "OUTDOOR"
      ? "Sân tập ngoài trời"
      : location === "INDOOR"
        ? "Phòng tập trong nhà"
        : location || null;
  const courseLevel = `Khóa ${
    CourseLevelLabel[classSession.scheduleLevel] ?? classSession.scheduleLevel
  }`;

  const startTime = classSession.startTime?.slice(0, 5);
  const endTime = classSession.endTime?.slice(0, 5);
  const sessionDate = new Date(
    `${classSession.sessionDate}T00:00:00`,
  ).toLocaleDateString("vi-VN");
  const coachName = classSession.primaryCoach?.fullName
    ? `HLV ${classSession.primaryCoach.fullName}`
    : null;
  const statusLabel = classSession.attendanceClosed
    ? "Đã đóng điểm danh"
    : classSession.status === "ACTIVE"
      ? "Đang diễn ra"
      : classSession.status === "COMPLETED"
        ? "Đã hoàn thành"
        : "Chưa diễn ra";

  return (
    <View style={styles.card}>
      {/* Top Row: Branch info & Active Session Status badge */}
      <View style={styles.topRow}>
        <View style={styles.branchWrapper}>
          <View style={styles.branchAvatar}>
            <AppIcon icon={<Home />} size={20} color={Colors.light.primary} />
          </View>
          <View style={styles.branchInfo}>
            <ThemedText type="subtitle" style={styles.branchName}>
              {branchName}
            </ThemedText>
            {locationName ? <View style={styles.roomRow}>
              <ThemedText type="bodySmall" style={styles.roomName}>
                {locationName}
              </ThemedText>
            </View> : null}
          </View>
        </View>

        <View style={styles.statusBadge}>
          <View style={styles.statusDot} />
          <ThemedText type="caption" style={styles.statusText}>
            {statusLabel}
          </ThemedText>
        </View>
      </View>

      {/* Time and Level Tag */}
      <View style={styles.timeRow}>
        <View style={styles.timeInfo}>
          <AppIcon icon={<Clock />} size={18} color={Colors.light.text} />
          <ThemedText type="heading" style={styles.timeText}>
            {startTime && endTime ? `${startTime} - ${endTime}` : "Chưa có giờ học"}
          </ThemedText>
        </View>

        <View style={styles.levelTag}>
          <ThemedText type="caption" style={styles.levelText}>
            {courseLevel}
          </ThemedText>
        </View>
      </View>

      <View style={styles.metaRows}>
        <View style={styles.metaRow}>
          <AppIcon icon={<Calendar />} size={16} color={Colors.light.textSecondary} />
          <ThemedText type="bodySmall" style={styles.metaText}>
            {sessionDate}
          </ThemedText>
        </View>
        {coachName ? (
          <View style={styles.metaRow}>
            <AppIcon icon={<Users2 />} size={16} color={Colors.light.textSecondary} />
            <ThemedText type="bodySmall" style={styles.metaText}>
              {coachName}
            </ThemedText>
          </View>
        ) : null}
      </View>

      <View style={styles.divider} />

      {/* Progress 1: Điểm danh */}
      <View style={styles.progressSection}>
        <View style={styles.progressHeader}>
          <View style={styles.progressTitleLeft}>
            <AppIcon icon={<Users2 />} size={18} color={Colors.light.primary} />
            <ThemedText type="body" style={styles.progressTitle}>
              Điểm danh:{" "}
              <ThemedText
                type="subtitle"
                style={{ color: Colors.light.primary }}
              >
                {stats.presentCount}/{stats.totalStudents}
              </ThemedText>{" "}
              võ sinh
            </ThemedText>
          </View>
          <ThemedText
            type="subtitle"
            style={[styles.percentText, { color: Colors.light.primary }]}
          >
            {stats.attendancePercent}%
          </ThemedText>
        </View>

        <View style={styles.progressBarTrack}>
          <View
            style={[
              styles.progressBarFill,
              {
                width: `${Math.min(stats.attendancePercent, 100)}%`,
                backgroundColor: Colors.light.primary,
              },
            ]}
          />
        </View>
      </View>

      {/* Progress 2: Đánh giá */}
      <View style={[styles.progressSection, { marginTop: 14 }]}>
        <View style={styles.progressHeader}>
          <View style={styles.progressTitleLeft}>
            <AppIcon icon={<Star />} size={18} color="#8B5E55" />
            <ThemedText type="body" style={styles.progressTitle}>
              Đánh giá:{" "}
              <ThemedText type="subtitle" style={{ color: "#8B5E55" }}>
                {stats.evaluatedCount}/{stats.needEvaluationCount}
              </ThemedText>{" "}
              võ sinh
            </ThemedText>
          </View>
          <ThemedText
            type="subtitle"
            style={[styles.percentText, { color: "#8B5E55" }]}
          >
            {stats.evaluationPercent}%
          </ThemedText>
        </View>

        <View style={styles.progressBarTrack}>
          <View
            style={[
              styles.progressBarFill,
              {
                width: `${Math.min(stats.evaluationPercent, 100)}%`,
                backgroundColor: "#8B5E55",
              },
            ]}
          />
        </View>
      </View>

      {onManageTrials ? (
        <>
          <View style={styles.divider} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quản lý học viên tập thử"
            onPress={onManageTrials}
            style={({ pressed }) => [
              styles.trialRow,
              pressed && styles.trialRowPressed,
            ]}
          >
            <View style={styles.trialIconBox}>
              <AppIcon
                icon={<UserAdd />}
                size={20}
                color={Colors.light.primary}
              />
            </View>
            <View style={styles.trialCopy}>
              <ThemedText type="subtitle" style={styles.trialTitle}>
                Học viên tập thử
              </ThemedText>
              <ThemedText type="bodySmall" style={styles.trialSubtitle}>
                {trialCount} lượt điểm danh
              </ThemedText>
            </View>
            <View style={styles.manageAction}>
              <ThemedText type="bodySmall" style={styles.manageText}>
                Quản lý
              </ThemedText>
              <AppIcon
                icon={<ChevronRight />}
                size={16}
                color={Colors.light.primary}
              />
            </View>
          </Pressable>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.xl,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    ...effects.card,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  branchWrapper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  branchAvatar: {
    width: 44,
    height: 44,
    borderRadius: radii.lg,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  branchInfo: {
    gap: 2,
  },
  branchName: {
    fontSize: 17,
    fontWeight: "700",
    color: Colors.light.text,
  },
  roomRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  roomName: {
    fontSize: 13,
    color: Colors.light.textSecondary,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: "#ECFDF5",
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: "#A7F3D0",
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#10B981",
  },
  statusText: {
    color: "#065F46",
    fontWeight: "700",
    fontSize: 12,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 14,
  },
  metaRows: { gap: 6, marginTop: 10 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  metaText: { color: Colors.light.textSecondary },
  timeInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  timeText: {
    fontSize: 19,
    fontWeight: "800",
    color: Colors.light.text,
  },
  levelTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: "#F9FAFB",
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  levelText: {
    color: "#4B5563",
    fontWeight: "600",
    fontSize: 12,
  },
  coachRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 10,
  },
  coachAvatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#FEE2E2",
    alignItems: "center",
    justifyContent: "center",
  },
  coachName: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.light.text,
  },
  coachBelt: {
    fontSize: 13,
    color: Colors.light.textSecondary,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
    marginVertical: 14,
  },
  progressSection: {
    gap: 6,
  },
  progressHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  progressTitleLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  progressTitle: {
    fontSize: 14,
    color: Colors.light.text,
  },
  percentText: {
    fontSize: 15,
    fontWeight: "700",
  },
  progressBarTrack: {
    height: 7,
    borderRadius: radii.pill,
    backgroundColor: "#F3F4F6",
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    borderRadius: radii.pill,
  },
  progressFootnote: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 2,
  },
  footnoteText: {
    fontSize: 12,
    color: Colors.light.textSecondary,
  },
  footnoteHighlight: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.light.text,
  },
  trialRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 44,
  },
  trialRowPressed: {
    opacity: 0.72,
  },
  trialIconBox: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    backgroundColor: Colors.light.errorSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  trialCopy: {
    flex: 1,
    gap: 2,
  },
  trialTitle: {
    color: Colors.light.text,
    fontWeight: "700",
  },
  trialSubtitle: {
    color: Colors.light.textSecondary,
    fontVariant: ["tabular-nums"],
  },
  manageAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  manageText: {
    color: Colors.light.primary,
    fontWeight: "600",
  },
});
