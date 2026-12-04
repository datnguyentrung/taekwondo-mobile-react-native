import { Pressable, StyleSheet, View } from "react-native";
import { ChevronRight } from "reicon-react-native";

import type {
  CoursePurchaseBriefResponse,
  CoursePurchaseHistoryGroupResponse,
} from "@/features/course-purchase/api/course-purchase.dto";
import { AppIcon } from "@/shared/ui/AppIcon";
import { ThemedText } from "@/shared/ui/ThemedText";
import {
  AdminCard,
  AdminChip,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { activeEffect, Colors } from "@/theme";

export interface MyCoursePurchaseGroupCardProps {
  group: CoursePurchaseHistoryGroupResponse;
  onPressCourse: (courseId: string) => void;
  onPressPurchase: (
    purchase: CoursePurchaseBriefResponse,
    courseId: string,
  ) => void;
}

function formatDate(date?: string | null): string | null {
  if (!date) return null;
  const datePart = date.slice(0, 10);
  const [y, m, d] = datePart.split("-");
  return y && m && d ? `${d}/${m}/${y}` : datePart;
}

function getEnrollmentStatusMeta(status?: string | null): {
  label: string;
  tone: "success" | "warning" | "info" | "neutral";
} {
  switch (status) {
    case "ACTIVE":
      return { label: "Đang học", tone: "success" };
    case "PENDING":
      return { label: "Chờ bắt đầu", tone: "info" };
    case "PAUSED":
    case "RESERVED":
      return { label: "Bảo lưu", tone: "warning" };
    case "COMPLETED":
    case "EXPIRED":
      return { label: "Đã kết thúc", tone: "neutral" };
    default:
      return { label: status || "Đã mua", tone: "neutral" };
  }
}

/**
 * Displays a course group header and its purchased training plan packages.
 */
export function MyCoursePurchaseGroupCard({
  group,
  onPressCourse,
  onPressPurchase,
}: MyCoursePurchaseGroupCardProps) {
  return (
    <AdminCard style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Xem khóa học ${group.course.name}`}
        onPress={() => onPressCourse(group.course.courseId)}
        style={({ pressed }) => [
          styles.courseHeader,
          activeEffect(pressed, "pressedHighlight"),
        ]}
      >
        <ThemedText type="title" style={styles.courseTitle} numberOfLines={2}>
          {group.course.name}
        </ThemedText>
        <AppIcon
          icon={<ChevronRight />}
          size={18}
          color={Colors.light.textSecondary}
        />
      </Pressable>

      <View style={styles.purchaseList}>
        {group.purchases.map((purchase, index) => {
          const statusMeta = getEnrollmentStatusMeta(purchase.enrollmentStatus);
          const purchasedDate = formatDate(purchase.purchasedAt);
          const startDate = formatDate(purchase.startDate);
          const endDate = formatDate(purchase.endDate);
          const periodLabel =
            startDate && endDate
              ? `${startDate} - ${endDate}`
              : purchasedDate
                ? `Mua ngày ${purchasedDate}`
                : undefined;

          return (
            <Pressable
              key={purchase.coursePurchaseId}
              accessibilityRole="button"
              accessibilityLabel={`Xem gói ${purchase.trainingPlanName}`}
              onPress={() => onPressPurchase(purchase, group.course.courseId)}
              style={({ pressed }) => [
                styles.purchaseRow,
                index < group.purchases.length - 1 && styles.purchaseRowBorder,
                activeEffect(pressed, "pressedHighlight"),
              ]}
            >
              <View style={styles.purchaseCopy}>
                <ThemedText
                  type="featureLabel"
                  style={styles.planName}
                  numberOfLines={1}
                >
                  {purchase.trainingPlanName}
                </ThemedText>
                {periodLabel ? (
                  <ThemedText
                    type="bodySmall"
                    style={styles.periodText}
                    numberOfLines={1}
                  >
                    {periodLabel}
                  </ThemedText>
                ) : null}
              </View>
              <AdminChip label={statusMeta.label} tone={statusMeta.tone} />
            </Pressable>
          );
        })}
      </View>
    </AdminCard>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 0,
    overflow: "hidden",
  },
  courseHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: Colors.light.primarySoft,
  },
  courseTitle: {
    flex: 1,
    color: Colors.light.primary,
  },
  purchaseList: {
    paddingHorizontal: 16,
  },
  purchaseRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 12,
  },
  purchaseRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.light.divider,
  },
  purchaseCopy: {
    flex: 1,
    gap: 4,
  },
  planName: {
    color: Colors.light.text,
  },
  periodText: {
    color: Colors.light.textSecondary,
  },
});
