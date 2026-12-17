import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import {
  Calendar,
  CheckCircle,
  Clock,
  Lock,
  NoteText,
  User,
} from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { SurfaceCard } from "@/shared/ui/commerce/CommercePrimitives";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, effects, hexToRgba, radii } from "@/theme";
import type { AppIconElement } from "@/theme/icons";

import { SessionStatusColor } from "../../constants/class-session.constants";
import type { SessionDetailView } from "../../domain/sessionDetailView";

export function SessionSummaryCard({ view }: { view: SessionDetailView }) {
  return (
    <View style={styles.summary}>
      <View style={styles.summaryTop}>
        <View style={styles.levelChip}>
          <ThemedText type="featureLabel" style={styles.levelText}>
            {view.levelLabel.toUpperCase()}
          </ThemedText>
        </View>
        <View style={styles.statusPill}>
          <AppIcon
            icon={<CheckCircle />}
            size={16}
            color={SessionStatusColor[view.status]}
          />
          <ThemedText type="featureLabel" style={styles.statusPillText}>
            {view.statusLabel}
          </ThemedText>
        </View>
      </View>
      <ThemedText type="heading" style={styles.summaryTitle}>
        {view.courseName}
      </ThemedText>
      <SummaryRow icon={<Calendar />} text={view.dateLabel} />
      <View style={styles.summaryTimeRow}>
        <SummaryRow icon={<Clock />} text={view.timeLabel} strong />
        {view.durationLabel ? (
          <ThemedText type="bodySmall" style={styles.summaryDuration}>
            {view.durationLabel}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

function SummaryRow({
  icon,
  text,
  strong = false,
}: {
  icon: AppIconElement;
  text: string;
  strong?: boolean;
}) {
  return (
    <View style={styles.summaryRow}>
      <AppIcon icon={icon} size={20} color={Colors.light.surface} />
      <ThemedText
        type={strong ? "subtitle" : "body"}
        style={[styles.summaryText, strong ? styles.summaryStrong : null]}
      >
        {text}
      </ThemedText>
    </View>
  );
}

function Section({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <ThemedText type="subtitle" style={styles.sectionTitle}>
          {title}
        </ThemedText>
        {aside ? (
          <ThemedText type="bodySmall" style={styles.secondary}>
            {aside}
          </ThemedText>
        ) : null}
      </View>
      {children}
    </View>
  );
}

function InfoRow({
  icon,
  label,
  value,
  muted = false,
  divider = true,
}: {
  icon: AppIconElement;
  label: string;
  value: string;
  muted?: boolean;
  divider?: boolean;
}) {
  return (
    <View style={[styles.infoRow, divider ? styles.infoDivider : null]}>
      <View style={styles.infoIcon}>
        <AppIcon icon={icon} size={20} color={Colors.light.textSecondary} />
      </View>
      <View style={styles.infoBody}>
        <ThemedText type="caption" style={styles.secondary}>
          {label}
        </ThemedText>
        <ThemedText
          type="body"
          style={[styles.infoValue, muted ? styles.secondary : null]}
        >
          {value}
        </ThemedText>
      </View>
    </View>
  );
}

export function SessionInfoSection({ view }: { view: SessionDetailView }) {
  return (
    <Section title="Thông tin buổi tập">
      <SurfaceCard style={styles.cardFlush}>
        <InfoRow
          icon={<User />}
          label="Huấn luyện viên phụ trách"
          value={view.coachName}
          muted={!view.hasCoach}
        />
        <InfoRow
          icon={<Lock />}
          label="Điểm danh"
          value={view.attendanceLabel}
        />
        <InfoRow
          icon={<NoteText />}
          label="Ghi chú buổi tập"
          value={view.noteLabel}
          muted={!view.hasNote}
          divider={false}
        />
      </SurfaceCard>
    </Section>
  );
}

const RING_SIZE = 112;
const RING_STROKE = 12;

function ProgressRing({
  percent,
  completed,
  total,
}: {
  percent: number;
  completed: number;
  total: number;
}) {
  const radius = (RING_SIZE - RING_STROKE) / 2;
  const circumference = 2 * Math.PI * radius;
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Đã hoàn thành ${completed} trên ${total} buổi`}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      style={styles.ring}
    >
      <Svg width={RING_SIZE} height={RING_SIZE} style={styles.ringSvg}>
        <Circle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={radius}
          stroke={Colors.light.backgroundElement}
          strokeWidth={RING_STROKE}
          fill="none"
        />
        <Circle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={radius}
          stroke={SessionStatusColor.COMPLETED}
          strokeWidth={RING_STROKE}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={circumference * (1 - percent / 100)}
          transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
        />
      </Svg>
      <ThemedText type="heading" style={styles.ringPercent}>
        {percent}%
      </ThemedText>
      <ThemedText type="caption" style={styles.secondary}>
        {completed}/{total} buổi
      </ThemedText>
    </View>
  );
}

function LegendRow({
  status,
  label,
  value,
}: {
  status: keyof typeof SessionStatusColor;
  label: string;
  value: number;
}) {
  return (
    <View style={styles.legendRow}>
      <View
        style={[styles.dot, { backgroundColor: SessionStatusColor[status] }]}
      />
      <ThemedText type="bodySmall" style={styles.legendLabel}>
        {label}
      </ThemedText>
      <ThemedText type="subtitle" style={styles.legendValue}>
        {value}
      </ThemedText>
    </View>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.miniStat}>
      <ThemedText type="heading" style={styles.miniValue}>
        {value}
      </ThemedText>
      <ThemedText type="bodySmall" style={styles.secondary}>
        {label}
      </ThemedText>
    </View>
  );
}

export function LearningProgressSection({ view }: { view: SessionDetailView }) {
  const { progress } = view;
  return (
    <Section title="Tiến độ học tập" aside={`Tổng ${progress.total} buổi`}>
      <SurfaceCard>
        <View style={styles.progressTop}>
          <ProgressRing
            percent={progress.percent}
            completed={progress.completed}
            total={progress.total}
          />
          <View style={styles.legend}>
            <LegendRow
              status="COMPLETED"
              label="Đã hoàn thành"
              value={progress.completed}
            />
            <LegendRow
              status="SCHEDULED"
              label="Đã lên lịch"
              value={progress.scheduled}
            />
            <LegendRow
              status="ACTIVE"
              label="Đang diễn ra"
              value={progress.active}
            />
          </View>
        </View>
        <View style={styles.miniStats}>
          <MiniStat label="Hoãn" value={progress.postponed} />
          <MiniStat label="Đã hủy" value={progress.cancelled} />
          <MiniStat label="Kết thúc sớm" value={progress.terminated} />
        </View>
      </SurfaceCard>
    </Section>
  );
}

export function CourseCapacityCard({ view }: { view: SessionDetailView }) {
  const { course } = view;
  const tone = course.isActive
    ? Colors.light.success
    : Colors.light.textSecondary;
  return (
    <SurfaceCard style={styles.capacity}>
      <View>
        <ThemedText type="caption" style={styles.secondary}>
          Số lượng học viên tối đa
        </ThemedText>
        <ThemedText type="subtitle" style={styles.capacityValue}>
          {course.enrolled} / {course.capacity}{" "}
          <ThemedText type="bodySmall" style={styles.secondary}>
            học viên
          </ThemedText>
        </ThemedText>
      </View>
      <View
        style={[styles.courseBadge, { backgroundColor: hexToRgba(tone, 0.12) }]}
      >
        <View style={[styles.dot, { backgroundColor: tone }]} />
        <ThemedText type="featureLabel" style={{ color: tone }}>
          {course.statusLabel}
        </ThemedText>
      </View>
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  secondary: { color: Colors.light.textSecondary },
  summary: {
    gap: 10,
    padding: 16,
    borderRadius: radii.xl,
    backgroundColor: Colors.light.header,
    ...effects.soft,
  },
  summaryTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  levelChip: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radii.md,
    backgroundColor: hexToRgba(Colors.light.surface, 0.2),
  },
  levelText: { color: Colors.light.surface },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: Colors.light.surface,
  },
  statusPillText: { color: Colors.light.text },
  summaryTitle: { color: Colors.light.surface },
  summaryRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  summaryTimeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  summaryText: { color: Colors.light.surface },
  summaryStrong: { fontWeight: "700" },
  summaryDuration: { color: hexToRgba(Colors.light.surface, 0.85) },
  section: { gap: 10 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: { color: Colors.light.text },
  cardFlush: { paddingVertical: 0 },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },
  infoDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.light.divider,
  },
  infoIcon: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: Colors.light.backgroundElement,
  },
  infoBody: { flex: 1, minWidth: 0 },
  infoValue: { fontWeight: "600", color: Colors.light.text },
  progressTop: { flexDirection: "row", alignItems: "center", gap: 20 },
  ring: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  ringSvg: { position: "absolute" },
  ringPercent: { color: Colors.light.text },
  legend: { flex: 1, gap: 12 },
  legendRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  legendLabel: { flex: 1, color: Colors.light.text },
  legendValue: { color: Colors.light.text },
  dot: { width: 8, height: 8, borderRadius: radii.pill },
  miniStats: {
    flexDirection: "row",
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.light.divider,
  },
  miniStat: { flex: 1, alignItems: "center", gap: 2 },
  miniValue: { color: Colors.light.textSecondary },
  capacity: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  capacityValue: { color: Colors.light.text },
  courseBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
  },
});
