import { Linking, Pressable, StyleSheet, View } from "react-native";
import { Headset, InfoCircle, User } from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { ThemedText } from "@/shared/ui/ThemedText";
import { activeEffect, Colors, effects, hexToRgba, radii } from "@/theme";
import type { LeadListItem } from "../api/crm.api";
import {
  getLeadAssigneeDisplay,
  getLeadSourceLabel,
  getLeadStatusBadge,
  getLeadTimestampDisplay,
} from "../domain/leadList.domain";

export interface LeadListCardProps {
  lead: LeadListItem;
  onPress: () => void;
}

function formatCreatedAt(iso?: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const mo = String(date.getMonth() + 1).padStart(2, "0");
  return `${hh}:${mm}, ${dd}/${mo}`;
}

export function LeadListCard({ lead, onPress }: LeadListCardProps) {
  const statusBadge = getLeadStatusBadge(lead.status);
  const isClosed = statusBadge.isClosed;
  const sourceLabel =
    lead.intakeChannel === "TBOT"
      ? "TBot"
      : getLeadSourceLabel(lead.acquisitionSource);
  const assignee = getLeadAssigneeDisplay(
    lead.assignedUserId,
    lead.assignedPersonName ?? lead.assignedUserName,
  );
  const timestamp = getLeadTimestampDisplay(
    lead.nextFollowUpAt,
    lead.createdAt,
  );
  const createdLabel = formatCreatedAt(lead.createdAt) ?? timestamp.text;
  const referrerLabel =
    lead.referredByPersonName?.trim() ||
    (lead.referredByUserId ? "Chưa rõ tên" : "—");
  const hasPhone = Boolean(lead.phoneNumber?.trim());

  const nameColor = isClosed ? Colors.light.textSecondary : Colors.light.text;
  const phoneColor = Colors.light.textSecondary;

  const handleCallPress = (e: { stopPropagation?: () => void }) => {
    e.stopPropagation?.();
    const cleaned = lead.phoneNumber?.replace(/\s+/g, "");
    if (cleaned) {
      void Linking.openURL(`tel:${cleaned}`);
    }
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Xem chi tiết ghi danh ${lead.fullName}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        activeEffect(pressed, "pressedHighlight"),
      ]}
    >
      {/* Top Region */}
      <View style={styles.topRegion}>
        <View style={styles.rowBetween}>
          <View style={styles.leftFlex}>
            <ThemedText
              type="subtitle"
              style={[styles.fullName, { color: nameColor }]}
              numberOfLines={1}
            >
              {lead.fullName}
            </ThemedText>
          </View>
          <View
            style={[
              styles.statusPill,
              { backgroundColor: statusBadge.backgroundColor },
            ]}
          >
            <View
              style={[
                styles.statusDot,
                { backgroundColor: statusBadge.dotColor },
              ]}
            />
            <ThemedText
              type="caption"
              style={[styles.statusText, { color: statusBadge.textColor }]}
              numberOfLines={1}
            >
              {statusBadge.label}
            </ThemedText>
          </View>
        </View>

        <View style={styles.rowBetween}>
          <View style={styles.leftFlex}>
            {hasPhone ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Gọi ${lead.phoneNumber}`}
                onPress={handleCallPress}
                hitSlop={6}
              >
                <ThemedText
                  type="bodySmall"
                  style={[styles.phoneText, { color: phoneColor }]}
                  numberOfLines={1}
                >
                  {lead.phoneNumber}
                </ThemedText>
              </Pressable>
            ) : (
              <View style={styles.inlineIconRow}>
                <AppIcon
                  icon={<InfoCircle />}
                  size={15}
                  color={Colors.light.warning}
                />
                <ThemedText
                  type="bodySmall"
                  style={styles.missingPhoneText}
                  numberOfLines={1}
                >
                  Chưa có SĐT
                </ThemedText>
              </View>
            )}
          </View>

          {sourceLabel ? (
            <View style={styles.sourceTag}>
              <ThemedText
                type="caption"
                style={styles.sourceText}
                numberOfLines={1}
              >
                {sourceLabel}
              </ThemedText>
            </View>
          ) : null}
        </View>
      </View>

      <View style={styles.divider} />

      {/* Bottom Region */}
      <View style={styles.metaList}>
        <View style={styles.rowBetween}>
          <View style={styles.inlineIconRow}>
            <AppIcon
              icon={<Headset />}
              size={15}
              color={Colors.light.textSecondary}
            />
            <ThemedText type="caption" style={styles.metaLabel}>
              Phụ trách tư vấn
            </ThemedText>
          </View>
          <ThemedText
            type="caption"
            style={[
              styles.metaValue,
              assignee.tone === "assigned" && styles.metaValueBold,
            ]}
            numberOfLines={1}
          >
            {assignee.text}
          </ThemedText>
        </View>

        <View style={styles.rowBetween}>
          <View style={styles.inlineIconRow}>
            <AppIcon
              icon={<User />}
              size={15}
              color={Colors.light.textSecondary}
            />
            <ThemedText type="caption" style={styles.metaLabel}>
              Người giới thiệu
            </ThemedText>
          </View>
          <ThemedText type="caption" style={styles.metaValue} numberOfLines={1}>
            {referrerLabel}
          </ThemedText>
        </View>
        <View style={styles.divider} />

        <View style={[styles.rowBetween, styles.createdAtRow]}>
          <ThemedText type="caption" style={styles.createdAtLabel}>
            Thời gian ghi danh
          </ThemedText>
          <ThemedText
            type="caption"
            style={[styles.createdAtValue, styles.tabular]}
            numberOfLines={1}
          >
            {createdLabel}
          </ThemedText>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.7),
    paddingVertical: 14,
    paddingHorizontal: 16,
    ...effects.soft,
  },
  topRegion: {
    gap: 6,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  leftFlex: {
    flex: 1,
    minWidth: 0,
  },
  inlineIconRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  fullName: {
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 22,
  },
  statusPill: {
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 16,
  },
  phoneText: {
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
    fontVariant: ["tabular-nums"],
  },
  missingPhoneText: {
    fontSize: 14,
    fontWeight: "500",
    fontStyle: "italic",
    color: Colors.light.warning,
    lineHeight: 20,
  },
  sourceTag: {
    flexShrink: 0,
    backgroundColor: hexToRgba(Colors.light.divider, 0.35),
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radii.sm,
    borderCurve: "continuous",
  },
  sourceText: {
    fontSize: 12,
    fontWeight: "500",
    lineHeight: 16,
    color: Colors.light.textSecondary,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
    marginVertical: 10,
  },
  metaList: {
    gap: 6,
  },
  metaLabel: {
    fontSize: 13,
    lineHeight: 18,
    color: Colors.light.textSecondary,
  },
  metaValue: {
    flexShrink: 1,
    textAlign: "right",
    fontSize: 13,
    lineHeight: 18,
    color: Colors.light.textSecondary,
  },
  metaValueBold: {
    fontWeight: "700",
    color: Colors.light.text,
  },
  createdAtRow: {
    marginTop: 2,
  },
  createdAtLabel: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "400",
    color: Colors.light.textSecondary,
  },
  createdAtValue: {
    flexShrink: 1,
    textAlign: "right",
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "400",
    color: Colors.light.textSecondary,
  },
  tabular: {
    fontVariant: ["tabular-nums"],
  },
});
