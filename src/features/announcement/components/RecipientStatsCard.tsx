import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/shared/ui/ThemedText";
import { AdminCard } from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors, radii } from "@/theme";

import type { AnnouncementPreviewResponse } from "../api/announcement.dto";

type RecipientStatsCardProps = {
  preview: AnnouncementPreviewResponse;
};

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View
      style={styles.stat}
      accessible
      accessibilityLabel={`${label}: ${value}`}
    >
      <ThemedText type="heading">{value.toLocaleString("vi-VN")}</ThemedText>
      <ThemedText type="bodySmall" themeColor="textSecondary">
        {label}
      </ThemedText>
    </View>
  );
}

/** "Thống kê người nhận" — every number comes from the preview response. */
export function RecipientStatsCard({ preview }: RecipientStatsCardProps) {
  return (
    <AdminCard style={styles.card}>
      <ThemedText type="featureLabel">Thống kê người nhận</ThemedText>
      <View style={styles.grid}>
        <Stat label="Học viên liên quan" value={preview.studentCount} />
        <Stat label="Tài khoản duy nhất" value={preview.uniqueAccountCount} />
        <Stat label="Dòng thông báo inbox" value={preview.recipientCount} />
        <Stat
          label="Tài khoản có thể nhận push"
          value={preview.pushEligibleAccountCount}
        />
      </View>
    </AdminCard>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  stat: {
    flexBasis: "47%",
    flexGrow: 1,
    gap: 2,
    padding: 12,
    borderRadius: radii.md,
    backgroundColor: Colors.light.background,
  },
});
