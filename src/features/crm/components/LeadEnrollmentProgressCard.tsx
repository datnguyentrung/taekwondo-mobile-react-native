import { StyleSheet, View } from "react-native";
import { Check } from "reicon-react-native";

import type { LeadStatus } from "@/contract/java-enums";
import { AppIcon } from "@/shared/ui/AppIcon";
import { ThemedText } from "@/shared/ui/ThemedText";
import {
  AdminButton,
  AdminCard,
  AdminSectionHeader,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors, radii } from "@/theme";

const ENROLLMENT_STEPS = [
  { key: "lead", number: 1, label: "Ghi danh" },
  { key: "trial", number: 2, label: "Tập thử" },
  { key: "official", number: 3, label: "Chính thức" },
] as const;

export function getCompletedEnrollmentSteps(
  status?: LeadStatus | string | null,
): number {
  if (status === "CONVERTED") return 3;
  if (status === "TRIAL_BOOKED" || status === "TRIAL_ATTENDED") return 2;
  return 1;
}

export interface LeadEnrollmentProgressCardProps {
  status?: LeadStatus | string | null;
  onTrialRegister?: () => void;
  canTrialRegister?: boolean;
  onOfficialRegister?: () => void;
  officialRegisterLoading?: boolean;
  canOfficialRegister?: boolean;
}

export function LeadEnrollmentProgressCard({
  status,
  onTrialRegister,
  canTrialRegister = true,
  onOfficialRegister,
  officialRegisterLoading = false,
  canOfficialRegister = true,
}: LeadEnrollmentProgressCardProps) {
  const completedSteps = getCompletedEnrollmentSteps(status);
  const isClosed = status === "LOST" || status === "CONVERTED";
  const showTrialButton = Boolean(
    onTrialRegister && canTrialRegister && !isClosed,
  );
  const showOfficialButton = Boolean(
    onOfficialRegister && canOfficialRegister && !isClosed,
  );

  return (
    <AdminCard style={styles.card}>
      <AdminSectionHeader title="Tiến trình ghi danh" />

      <View
        accessibilityRole="progressbar"
        accessibilityValue={{
          min: 1,
          max: ENROLLMENT_STEPS.length,
          now: completedSteps,
        }}
        style={styles.stepsRow}
      >
        {ENROLLMENT_STEPS.map((step, index) => {
          const isCompleted = step.number <= completedSteps;
          const isLeftLineActive = index > 0 && step.number <= completedSteps;
          const isRightLineActive =
            index < ENROLLMENT_STEPS.length - 1 &&
            ENROLLMENT_STEPS[index + 1].number <= completedSteps;

          return (
            <View key={step.key} style={styles.stepColumn}>
              <View style={styles.stepTrack}>
                <View
                  style={[
                    styles.halfLine,
                    index === 0
                      ? styles.halfLineHidden
                      : isLeftLineActive
                        ? styles.connectorCompleted
                        : styles.connectorPending,
                  ]}
                />
                <View
                  style={[
                    styles.stepCircle,
                    isCompleted
                      ? styles.stepCircleCompleted
                      : styles.stepCirclePending,
                  ]}
                >
                  {isCompleted ? (
                    <AppIcon
                      icon={<Check />}
                      size={14}
                      color={Colors.light.surface}
                    />
                  ) : (
                    <ThemedText type="caption" style={styles.stepNumber}>
                      {step.number}
                    </ThemedText>
                  )}
                </View>
                <View
                  style={[
                    styles.halfLine,
                    index === ENROLLMENT_STEPS.length - 1
                      ? styles.halfLineHidden
                      : isRightLineActive
                        ? styles.connectorCompleted
                        : styles.connectorPending,
                  ]}
                />
              </View>

              <ThemedText
                type="bodySmall"
                numberOfLines={1}
                style={[
                  styles.stepLabel,
                  isCompleted
                    ? styles.stepLabelActive
                    : styles.stepLabelInactive,
                ]}
              >
                {step.label}
              </ThemedText>
            </View>
          );
        })}
      </View>

      {(showTrialButton || showOfficialButton) ? (
        <View style={styles.actionsRow}>
          {showTrialButton && onTrialRegister ? (
            <AdminButton
              label="Tập thử"
              variant="secondary"
              onPress={onTrialRegister}
              style={styles.actionButton}
            />
          ) : null}
          {showOfficialButton && onOfficialRegister ? (
            <AdminButton
              label="Đăng ký chính thức"
              onPress={onOfficialRegister}
              loading={officialRegisterLoading}
              style={styles.actionButton}
            />
          ) : null}
        </View>
      ) : null}
    </AdminCard>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 16,
  },
  stepsRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  stepColumn: {
    flex: 1,
    alignItems: "center",
    gap: 8,
  },
  stepTrack: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
  },
  halfLine: {
    flex: 1,
    height: 2,
  },
  halfLineHidden: {
    backgroundColor: "transparent",
  },
  connectorCompleted: {
    backgroundColor: Colors.light.primary,
  },
  connectorPending: {
    backgroundColor: Colors.light.divider,
  },
  stepCircle: {
    width: 28,
    height: 28,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  stepCircleCompleted: {
    backgroundColor: Colors.light.primary,
  },
  stepCirclePending: {
    backgroundColor: Colors.light.backgroundSelected,
  },
  stepNumber: {
    color: Colors.light.textSecondary,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  stepLabel: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: "center",
  },
  stepLabelActive: {
    color: Colors.light.primary,
    fontWeight: "600",
  },
  stepLabelInactive: {
    color: Colors.light.textSecondary,
    fontWeight: "500",
  },
  actionsRow: {
    flexDirection: "row",
    gap: 12,
  },
  actionButton: {
    flex: 1,
    paddingHorizontal: 10,
    borderRadius: radii.md,
    borderCurve: "continuous",
  },
});
