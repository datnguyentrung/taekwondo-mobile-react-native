import { Pressable, StyleSheet, View } from "react-native";
import { ChevronRight } from "reicon-react-native";

import type { CourseView } from "@/features/course/domain/course.types";
import {
  type CourseLevelGroup,
  formatCourseBranchSummary,
} from "@/features/course/utils/courseCatalogViewModel";
import { AppIcon } from "@/shared/ui/AppIcon";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, activeEffect, effects, hexToRgba, radii } from "@/theme";

interface CourseLevelGroupSectionProps {
  group: CourseLevelGroup;
  onPressCourse: (course: CourseView) => void;
}

export function CourseLevelGroupSection({
  group,
  onPressCourse,
}: CourseLevelGroupSectionProps) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleRow}>
          <View
            style={[styles.accentBar, { backgroundColor: group.accentColor }]}
          />
          <ThemedText
            type="featureLabel"
            style={[styles.sectionTitle, { color: group.accentColor }]}
          >
            {group.title}
          </ThemedText>
        </View>
        <ThemedText type="bodySmall" style={styles.sectionCount}>
          {group.courses.length} khóa học
        </ThemedText>
      </View>

      <View style={styles.card}>
        {group.courses.map((course, index) => {
          const enrolled = course.enrolledStudentCount ?? 0;
          const capacity = course.capacity ?? 0;
          const branchSummary = formatCourseBranchSummary(course);

          return (
            <View key={course.courseId}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${course.courseName}, ${branchSummary}, ${enrolled}/${capacity}`}
                onPress={() => onPressCourse(course)}
                style={({ pressed }) => [
                  styles.row,
                  activeEffect(pressed, "pressed"),
                ]}
              >
                <View style={styles.rowText}>
                  <ThemedText
                    type="subtitle"
                    numberOfLines={2}
                    style={styles.courseName}
                  >
                    {course.courseName}
                  </ThemedText>
                  <ThemedText
                    type="bodySmall"
                    numberOfLines={1}
                    style={styles.branchText}
                  >
                    {branchSummary}
                  </ThemedText>
                </View>

                <View style={styles.rowRight}>
                  <ThemedText type="subtitle" style={styles.capacityText}>
                    {enrolled}/{capacity}
                  </ThemedText>
                  <AppIcon
                    icon={<ChevronRight />}
                    size={16}
                    color={Colors.light.textSecondary}
                  />
                </View>
              </Pressable>

              {index < group.courses.length - 1 ? (
                <View style={styles.divider} />
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 2,
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  accentBar: {
    width: 4,
    height: 14,
    borderRadius: radii.pill,
  },
  sectionTitle: {
    fontWeight: "700",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  sectionCount: {
    color: Colors.light.textSecondary,
  },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.7),
    overflow: "hidden",
    ...effects.soft,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 64,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  rowText: {
    flex: 1,
    gap: 3,
  },
  courseName: {
    color: Colors.light.text,
    fontWeight: "700",
  },
  branchText: {
    color: Colors.light.textSecondary,
  },
  rowRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  capacityText: {
    color: Colors.light.text,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: hexToRgba(Colors.light.divider, 0.8),
    marginHorizontal: 16,
  },
});
