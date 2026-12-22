import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { FaceScanSquare, Pen2 } from "reicon-react-native";

import type { PersonResponse } from "@/features/person/api/person.dto";
import {
  BeltLabel,
  PersonStatusLabel,
} from "@/features/person/constants/person.constants";
import { AppIcon } from "@/shared/ui/AppIcon";
import { ThemedText } from "@/shared/ui/ThemedText";
import { UserAvatar } from "@/shared/ui/UserAvatar";
import { SurfaceCard } from "@/shared/ui/commerce/CommercePrimitives";
import {
  activeEffect,
  colorPrimitives,
  Colors,
  effects,
  hexToRgba,
  radii,
} from "@/theme";

function formatDateDMY(value?: string | null): string | null {
  if (!value) return null;
  const [year, month, day] = value.slice(0, 10).split("-");
  if (!year || !month || !day) return value;
  return `${day}/${month}/${year}`;
}

function calculateAge(birthDate?: string | null): number | null {
  if (!birthDate) return null;
  const [yearStr, monthStr, dayStr] = birthDate.slice(0, 10).split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  if (
    !Number.isFinite(year) ||
    !Number.isFinite(month) ||
    !Number.isFinite(day)
  ) {
    return null;
  }
  const now = new Date();
  let age = now.getFullYear() - year;
  const hasHadBirthday =
    now.getMonth() + 1 > month ||
    (now.getMonth() + 1 === month && now.getDate() >= day);
  if (!hasHadBirthday) age -= 1;
  return age >= 0 && age <= 150 ? age : null;
}

function formatTenure(startDate?: string | null): string {
  if (!startDate) return "Chưa cập nhật";
  const [yearStr, monthStr, dayStr] = startDate.slice(0, 10).split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  if (
    !Number.isFinite(year) ||
    !Number.isFinite(month) ||
    !Number.isFinite(day)
  ) {
    return "Chưa cập nhật";
  }
  const now = new Date();
  let totalMonths =
    (now.getFullYear() - year) * 12 + (now.getMonth() + 1 - month);
  if (now.getDate() < day) totalMonths -= 1;
  if (totalMonths < 0) return "Chưa bắt đầu";
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  if (years === 0 && months === 0) return "Dưới 1 tháng";
  if (years === 0) return `${months} tháng`;
  if (months === 0) return `${years} năm`;
  return `${years} năm ${months} tháng`;
}

function getStatusColors(status?: string | null) {
  if (status === "ACTIVE") {
    return {
      background: Colors.light.successSoft,
      dot: Colors.light.success,
      text: colorPrimitives.green[700],
    };
  }
  if (status === "INACTIVE") {
    return {
      background: Colors.light.warningSoft,
      dot: Colors.light.warning,
      text: colorPrimitives.amber[700],
    };
  }
  if (status === "SUSPENDED") {
    return {
      background: Colors.light.errorSoft,
      dot: Colors.light.error,
      text: Colors.light.error,
    };
  }
  return {
    background: Colors.light.backgroundElement,
    dot: Colors.light.textSecondary,
    text: Colors.light.textSecondary,
  };
}

export function PersonDetailHeroCard({
  person,
  resolvedKind,
  avatarUrl,
  onAvatarPress,
  isAvatarUpdating = false,
  avatarUpdateStatus,
}: {
  person: PersonResponse;
  resolvedKind: "student" | "coach";
  avatarUrl?: string | null;
  onAvatarPress?: () => void;
  isAvatarUpdating?: boolean;
  avatarUpdateStatus?: string | null;
}) {
  const roleLabel =
    person.position?.name ||
    (resolvedKind === "coach" ? "Huấn luyện viên" : "Học viên");
  const age = calculateAge(person.birthDate);
  const subtitle = age != null ? `${roleLabel} · ${age} tuổi` : roleLabel;
  const beltLabel =
    BeltLabel[person.currentBelt] || person.currentBelt || "Chưa có đai";
  const statusLabel =
    PersonStatusLabel[person.status] || person.status || "Đang hoạt động";
  const statusColors = getStatusColors(person.status);
  const codeLabel =
    resolvedKind === "coach" ? "Mã huấn luyện viên" : "Mã học viên";
  const personCode =
    person.personCode || person.personId.substring(0, 8).toUpperCase();
  const infoRows = [
    { label: "Ngày sinh", value: formatDateDMY(person.birthDate) },
    {
      label: "Giới tính",
      value:
        person.gender === true
          ? "Nam"
          : person.gender === false
            ? "Nữ"
            : null,
    },
    { label: "Email", value: person.email?.trim() || null },
    { label: "Số định danh cá nhân", value: person.nationalCode?.trim() || null },
  ];

  return (
    <SurfaceCard style={styles.heroCard}>
      <View style={styles.heroTopRow}>
        <Pressable
          disabled={!onAvatarPress || isAvatarUpdating}
          onPress={onAvatarPress}
          accessibilityRole={onAvatarPress ? "button" : undefined}
          accessibilityLabel={onAvatarPress ? "Đổi ảnh đại diện" : undefined}
          style={({ pressed }) => [
            styles.avatarWrap,
            onAvatarPress ? activeEffect(pressed, "pressedScale") : null,
          ]}
        >
          <View style={styles.avatar}>
            <UserAvatar
              name={person.fullName}
              imageUrl={avatarUrl}
              gender={person.gender}
              size={64}
            />
            {isAvatarUpdating ? (
              <View style={styles.avatarLoadingOverlay}>
                <ActivityIndicator size="small" color={Colors.light.surface} />
                {avatarUpdateStatus ? (
                  <ThemedText style={styles.avatarLoadingText}>
                    {avatarUpdateStatus}
                  </ThemedText>
                ) : null}
              </View>
            ) : null}
          </View>
          {onAvatarPress ? (
            <View style={styles.editBadge}>
              <AppIcon icon={<Pen2 />} size={13} color={Colors.light.text} />
            </View>
          ) : null}
        </Pressable>

        <View style={styles.heroCopy}>
          <ThemedText
            type="title"
            selectable
            numberOfLines={2}
            style={styles.heroName}
          >
            {person.fullName}
          </ThemedText>
          <ThemedText
            type="bodySmall"
            numberOfLines={1}
            style={styles.secondaryText}
          >
            {subtitle}
          </ThemedText>
          <View style={styles.badgeRow}>
            <View
              style={[
                styles.statusPill,
                { backgroundColor: statusColors.background },
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: statusColors.dot },
                ]}
              />
              <ThemedText
                type="caption"
                style={[styles.statusPillText, { color: statusColors.text }]}
              >
                {statusLabel}
              </ThemedText>
            </View>
            <View style={styles.beltPill}>
              <ThemedText type="caption" style={styles.beltPillText}>
                {beltLabel}
              </ThemedText>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.hairlineDivider} />

      <View style={styles.codeRow}>
        <ThemedText type="bodySmall" style={styles.secondaryText}>
          {codeLabel}
        </ThemedText>
        <ThemedText type="bodySmall" selectable style={styles.codeValue}>
          {personCode}
        </ThemedText>
      </View>

      <View style={styles.mergedInfoList}>
        {infoRows.map((row) => (
          <View key={row.label}>
            <View style={styles.hairlineDivider} />
            <View style={styles.infoRow}>
              <ThemedText type="bodySmall" style={styles.infoLabel}>
                {row.label}
              </ThemedText>
              <ThemedText
                type="bodySmall"
                selectable={Boolean(row.value)}
                numberOfLines={1}
                style={row.value ? styles.infoValue : styles.infoPlaceholder}
              >
                {row.value ?? "Chưa cập nhật"}
              </ThemedText>
            </View>
          </View>
        ))}
      </View>
    </SurfaceCard>
  );
}

export function PersonDetailInfoCard({ person }: { person: PersonResponse }) {
  const birthDateText = formatDateDMY(person.birthDate);
  const genderText =
    person.gender === true ? "Nam" : person.gender === false ? "Nữ" : null;
  const emailText = person.email?.trim() || null;
  const nationalCodeText = person.nationalCode?.trim() || null;

  const rows = [
    { label: "Ngày sinh", value: birthDateText },
    { label: "Giới tính", value: genderText },
    { label: "Email", value: emailText },
    { label: "Số định danh cá nhân", value: nationalCodeText },
  ];

  return (
    <View style={styles.section}>
      <SurfaceCard style={styles.listCard}>
        {rows.map((row, index) => (
          <View key={row.label}>
            {index > 0 ? <View style={styles.hairlineDivider} /> : null}
            <View style={styles.infoRow}>
              <ThemedText type="bodySmall" style={styles.infoLabel}>
                {row.label}
              </ThemedText>
              <ThemedText
                type="bodySmall"
                selectable={Boolean(row.value)}
                numberOfLines={1}
                style={row.value ? styles.infoValue : styles.infoPlaceholder}
              >
                {row.value ?? "Chưa cập nhật"}
              </ThemedText>
            </View>
          </View>
        ))}
      </SurfaceCard>
    </View>
  );
}

export function PersonDetailTrainingCard({
  person,
}: {
  person: PersonResponse;
}) {
  const startDateText = formatDateDMY(person.startDate) ?? "Chưa cập nhật";
  const tenureText = formatTenure(person.startDate);

  return (
    <View style={styles.section}>
      <SurfaceCard style={styles.trainingCard}>
        <View style={styles.trainingCol}>
          <ThemedText type="bodySmall" style={styles.secondaryText}>
            Ngày bắt đầu
          </ThemedText>
          <ThemedText type="action" selectable style={styles.trainingValue}>
            {startDateText}
          </ThemedText>
        </View>
        <View style={styles.verticalDivider} />
        <View style={styles.trainingCol}>
          <ThemedText type="bodySmall" style={styles.secondaryText}>
            Thời gian gắn bó
          </ThemedText>
          <ThemedText type="action" selectable style={styles.trainingValue}>
            {tenureText}
          </ThemedText>
        </View>
      </SurfaceCard>
    </View>
  );
}

export function PersonDetailFaceCard({
  hasFaceImage,
  actionLabel,
  onActionPress,
}: {
  hasFaceImage: boolean;
  actionLabel?: string;
  onActionPress?: () => void;
}) {
  return (
    <View style={styles.section}>
      <ThemedText type="featureLabel" style={styles.sectionTitle}>
        Nhận diện khuôn mặt
      </ThemedText>
      <SurfaceCard style={styles.faceCard}>
        <View
          style={[
            styles.faceIconBox,
            hasFaceImage ? styles.faceIconBoxActive : null,
          ]}
        >
          <AppIcon
            icon={<FaceScanSquare />}
            size={24}
            color={
              hasFaceImage
                ? colorPrimitives.green[700]
                : Colors.light.textSecondary
            }
          />
        </View>
        <View style={styles.faceCopy}>
          <ThemedText type="featureLabel" style={styles.faceTitle}>
            {hasFaceImage ? "Đã có ảnh khuôn mặt" : "Chưa có ảnh khuôn mặt"}
          </ThemedText>
          <ThemedText type="caption" style={styles.secondaryText}>
            {hasFaceImage
              ? "Sẵn sàng hỗ trợ điểm danh"
              : "Thiết lập để hỗ trợ điểm danh"}
          </ThemedText>
        </View>
        {actionLabel && onActionPress ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={actionLabel}
            hitSlop={8}
            onPress={onActionPress}
            style={({ pressed }) => [
              styles.faceActionButton,
              activeEffect(pressed, "pressed"),
            ]}
          >
            <ThemedText type="featureLabel" style={styles.faceActionText}>
              {actionLabel}
            </ThemedText>
          </Pressable>
        ) : null}
      </SurfaceCard>
    </View>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    padding: 16,
    gap: 14,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  avatarWrap: {
    width: 64,
    height: 64,
  },
  avatar: {
    width: 64,
    height: 64,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.pill,
    backgroundColor: Colors.light.backgroundElement,
    overflow: "hidden",
  },
  avatarLoadingOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0, 0, 0, 0.42)",
  },
  avatarLoadingText: {
    marginTop: 3,
    color: Colors.light.surface,
    fontSize: 7,
    textAlign: "center",
  },
  editBadge: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 24,
    height: 24,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.light.surface,
    ...effects.card,
  },
  heroCopy: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  heroName: {
    color: Colors.light.text,
  },
  secondaryText: {
    color: Colors.light.textSecondary,
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: radii.pill,
  },
  statusPillText: {
    fontWeight: "600",
  },
  beltPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radii.pill,
    backgroundColor: colorPrimitives.neutral[400],
  },
  beltPillText: {
    color: Colors.light.surface,
    fontWeight: "600",
  },
  hairlineDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: hexToRgba(Colors.light.divider, 0.7),
  },
  codeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  codeValue: {
    color: Colors.light.text,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  mergedInfoList: {
    marginTop: -4,
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    color: Colors.light.text,
    fontSize: 15,
    fontWeight: "700",
  },
  listCard: {
    paddingVertical: 4,
    paddingHorizontal: 16,
    gap: 0,
  },
  infoRow: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 10,
  },
  infoLabel: {
    color: Colors.light.textSecondary,
  },
  infoValue: {
    flexShrink: 1,
    color: Colors.light.text,
    fontWeight: "600",
    textAlign: "right",
    fontVariant: ["tabular-nums"],
  },
  infoPlaceholder: {
    flexShrink: 1,
    color: colorPrimitives.neutral[200],
    textAlign: "right",
  },
  trainingCard: {
    flexDirection: "row",
    alignItems: "stretch",
    paddingVertical: 16,
    paddingHorizontal: 16,
    gap: 16,
  },
  trainingCol: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  trainingValue: {
    color: Colors.light.text,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  verticalDivider: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: hexToRgba(Colors.light.divider, 0.7),
  },
  faceCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 12,
  },
  faceIconBox: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.light.backgroundElement,
  },
  faceIconBoxActive: {
    backgroundColor: Colors.light.successSoft,
  },
  faceCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  faceTitle: {
    color: Colors.light.text,
  },
  faceActionButton: {
    minHeight: 44,
    justifyContent: "center",
    paddingLeft: 8,
  },
  faceActionText: {
    color: Colors.light.primary,
    fontWeight: "700",
  },
});
