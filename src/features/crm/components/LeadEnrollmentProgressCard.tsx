import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Check } from "reicon-react-native";

import type { LeadStatus } from "@/contract/java-enums";
import { useIsReadOnly } from "@/infrastructure/query/connectivity";
import { Accordion } from "@/shared/ui/Accordion";
import { AppIcon } from "@/shared/ui/AppIcon";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { ThemedText } from "@/shared/ui/ThemedText";
import {
  AdminButton,
  AdminCard,
  AdminListRow,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors, radii } from "@/theme";

import {
  LEAD_PROGRESS_STAGES,
  getLeadStageConfig,
  type LeadProgressActionId,
} from "../domain/leadStage.config";

export interface LeadEnrollmentProgressCardProps {
  status?: LeadStatus | string | null;
  createdAt?: string | null;
  lastContactedAt?: string | null;
  convertedAt?: string | null;
  canUpdateLead?: boolean;
  canCreateTrial?: boolean;
  pendingAction?: LeadProgressActionId | "lost" | null;
  onAction: (action: LeadProgressActionId) => void;
  onMarkLost?: () => void;
}

function formatStageTimestamp(value?: string | null): string | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(value);
  if (!match) return null;
  return `${match[4]}:${match[5]}, ${match[3]}/${match[2]}/${match[1]}`;
}

export function getCompletedEnrollmentSteps(
  status?: LeadStatus | string | null,
): number {
  return getLeadStageConfig(status).stageIndex;
}

export function LeadEnrollmentProgressCard({
  status,
  createdAt,
  lastContactedAt,
  convertedAt,
  canUpdateLead = false,
  canCreateTrial = false,
  pendingAction = null,
  onAction,
  onMarkLost,
}: LeadEnrollmentProgressCardProps) {
  const isReadOnly = useIsReadOnly();
  const [timelineOpen, setTimelineOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const config = getLeadStageConfig(status);
  const anyPending = pendingAction !== null;

  const isActionVisible = (id: LeadProgressActionId): boolean => {
    if (id === "viewTrials") return true;
    if (id === "bookTrial") return canCreateTrial;
    return canUpdateLead;
  };

  const isActionDisabled = (id: LeadProgressActionId): boolean => {
    if (id === "viewTrials") return false;
    return isReadOnly || anyPending;
  };

  const showPrimary =
    config.primaryAction && isActionVisible(config.primaryAction.id);
  const showSecondary =
    config.secondaryAction && isActionVisible(config.secondaryAction.id);
  const showTertiary =
    config.tertiaryAction && isActionVisible(config.tertiaryAction.id);
  const showMarkLostMenu = Boolean(
    config.canMarkLost && canUpdateLead && onMarkLost,
  );

  const segmentActiveColor =
    config.tone === "success" ? Colors.light.success : Colors.light.primary;

  return (
    <AdminCard style={styles.card}>
      <View style={styles.headerRow}>
        <ThemedText type="title">Tiến trình ghi danh</ThemedText>
        {showMarkLostMenu ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tùy chọn tiến trình ghi danh"
            hitSlop={8}
            testID="lead-progress-menu-button"
            onPress={() => setMenuOpen(true)}
            style={({ pressed }) => [
              styles.menuButton,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.dotsRow} accessibilityElementsHidden>
              <View style={styles.dotItem} />
              <View style={styles.dotItem} />
              <View style={styles.dotItem} />
            </View>
          </Pressable>
        ) : null}
      </View>

      {config.showProgress ? (
        <View
          accessibilityRole="progressbar"
          accessibilityValue={{
            min: 1,
            max: config.stageCount,
            now: config.stageIndex,
          }}
          style={styles.segmentsRow}
        >
          {LEAD_PROGRESS_STAGES.map((stage) => {
            const isCurrent = stage.index === config.stageIndex;
            return (
              <View
                key={stage.status}
                style={[
                  styles.segment,
                  isCurrent
                    ? { backgroundColor: segmentActiveColor }
                    : styles.segmentInactive,
                ]}
              />
            );
          })}
        </View>
      ) : null}

      <View style={styles.stageCopy}>
        {config.showProgress ? (
          <ThemedText type="caption" themeColor="textSecondary">
            Giai đoạn {config.stageIndex} / {config.stageCount}
          </ThemedText>
        ) : null}
        <ThemedText
          type="heading"
          style={[
            styles.stageTitle,
            config.tone === "success" ? styles.stageTitleSuccess : null,
          ]}
        >
          {config.title}
        </ThemedText>
        <ThemedText type="bodySmall" themeColor="textSecondary">
          {config.description}
        </ThemedText>
      </View>

      {showPrimary || showSecondary || showTertiary ? (
        <View style={styles.actionsColumn}>
          {showPrimary && config.primaryAction ? (
            <AdminButton
              label={config.primaryAction.label}
              variant={config.tone === "neutral" ? "secondary" : "primary"}
              loading={pendingAction === config.primaryAction.id}
              disabled={isActionDisabled(config.primaryAction.id)}
              onPress={() => onAction(config.primaryAction!.id)}
              style={
                config.tone === "neutral" ? styles.neutralPrimaryBtn : undefined
              }
            />
          ) : null}

          {showSecondary && config.secondaryAction ? (
            <AdminButton
              label={config.secondaryAction.label}
              variant="secondary"
              loading={pendingAction === config.secondaryAction.id}
              disabled={isActionDisabled(config.secondaryAction.id)}
              onPress={() => onAction(config.secondaryAction!.id)}
              style={styles.outlineButton}
            />
          ) : null}

          {showTertiary && config.tertiaryAction ? (
            <AdminButton
              label={config.tertiaryAction.label}
              variant="text"
              loading={pendingAction === config.tertiaryAction.id}
              disabled={isActionDisabled(config.tertiaryAction.id)}
              onPress={() => onAction(config.tertiaryAction!.id)}
            />
          ) : null}
        </View>
      ) : null}

      <View style={styles.divider} />

      <Accordion
        title="Xem toàn bộ tiến trình"
        expanded={timelineOpen}
        onToggle={() => setTimelineOpen((prev) => !prev)}
        testID="lead-progress-accordion"
        style={styles.accordion}
      >
        <View style={styles.timeline}>
          {LEAD_PROGRESS_STAGES.map((stage, idx) => {
            const isCurrent =
              config.showProgress && stage.index === config.stageIndex;
            const timestamp =
              stage.status === "NEW"
                ? formatStageTimestamp(createdAt)
                : stage.status === "CONTACTED" && lastContactedAt
                  ? `Liên hệ gần nhất: ${formatStageTimestamp(lastContactedAt)}`
                  : stage.status === "CONVERTED" && status === "CONVERTED"
                    ? formatStageTimestamp(convertedAt)
                    : null;
            const isVerifiedDone =
              (stage.status === "NEW" && Boolean(createdAt)) ||
              (stage.status === "CONTACTED" && Boolean(lastContactedAt)) ||
              (stage.status === "CONVERTED" && status === "CONVERTED");
            const isLast = idx === LEAD_PROGRESS_STAGES.length - 1;

            return (
              <View key={stage.status} style={styles.timelineRow}>
                <View style={styles.timelineRail}>
                  <View
                    style={[
                      styles.timelineDot,
                      isCurrent
                        ? {
                            backgroundColor: segmentActiveColor,
                            borderColor: segmentActiveColor,
                          }
                        : isVerifiedDone
                          ? styles.timelineDotDone
                          : styles.timelineDotPending,
                    ]}
                  >
                    {isVerifiedDone || isCurrent ? (
                      <AppIcon
                        icon={<Check />}
                        size={11}
                        color={Colors.light.surface}
                      />
                    ) : null}
                  </View>
                  {!isLast ? <View style={styles.timelineLine} /> : null}
                </View>

                <View style={styles.timelineCopy}>
                  <ThemedText
                    type="featureLabel"
                    style={
                      isCurrent
                        ? { color: segmentActiveColor }
                        : !isVerifiedDone
                          ? styles.timelineMuted
                          : undefined
                    }
                  >
                    {stage.index}. {stage.timelineLabel}
                  </ThemedText>
                  {timestamp ? (
                    <ThemedText type="caption" themeColor="textSecondary">
                      {timestamp}
                    </ThemedText>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      </Accordion>

      <BottomSheetWindow
        visible={menuOpen}
        title="Thao tác tiến trình"
        heightRatio={0.32}
        onClose={() => setMenuOpen(false)}
      >
        <AdminListRow
          title="Ngừng chăm sóc"
          subtitle="Đóng quy trình chăm sóc hồ sơ ghi danh này"
          onPress={() => {
            setMenuOpen(false);
            onMarkLost?.();
          }}
        />
      </BottomSheetWindow>
    </AdminCard>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 14,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  menuButton: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  dotItem: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.light.text,
  },
  pressed: {
    opacity: 0.7,
  },
  segmentsRow: {
    flexDirection: "row",
    gap: 4,
  },
  segment: {
    flex: 1,
    height: 4,
    borderRadius: radii.pill,
  },
  segmentInactive: {
    backgroundColor: Colors.light.backgroundElement,
  },
  stageCopy: {
    gap: 4,
  },
  stageTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "700",
    color: Colors.light.text,
  },
  stageTitleSuccess: {
    color: Colors.light.success,
  },
  actionsColumn: {
    gap: 10,
  },
  outlineButton: {
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.divider,
  },
  neutralPrimaryBtn: {
    backgroundColor: Colors.light.text,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
  },
  accordion: {
    backgroundColor: "transparent",
  },
  timeline: {
    gap: 2,
    paddingTop: 4,
  },
  timelineRow: {
    flexDirection: "row",
    gap: 12,
    minHeight: 36,
  },
  timelineRail: {
    alignItems: "center",
    width: 20,
  },
  timelineDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  timelineDotDone: {
    backgroundColor: Colors.light.textSecondary,
    borderColor: Colors.light.textSecondary,
  },
  timelineDotPending: {
    backgroundColor: Colors.light.surface,
    borderColor: Colors.light.divider,
  },
  timelineLine: {
    flex: 1,
    width: 1.5,
    backgroundColor: Colors.light.divider,
    marginVertical: 2,
  },
  timelineCopy: {
    flex: 1,
    paddingBottom: 10,
    gap: 2,
  },
  timelineMuted: {
    color: Colors.light.textSecondary,
  },
});
