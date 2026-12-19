import { StyleSheet, View } from "react-native";

import { SkeletonBlock, SkeletonCard } from "@/shared/ui/skeleton";
import { radii } from "@/theme";

export interface SkeletonCardListProps {
  variant?: "branch" | "schedule" | "lead";
  count?: number;
}

/**
 * Renders shimmer skeleton cards matching real card heights to prevent layout shift.
 */
export function SkeletonCardList({
  variant = "branch",
  count = 4,
}: SkeletonCardListProps) {
  return (
    <View style={styles.list}>
      {Array.from({ length: count }, (_, index) => (
        <SkeletonCard
          key={index}
          borderRadius={radii.md}
          padding={16}
          style={styles.card}
        >
          {variant === "schedule" ? (
            <View style={styles.scheduleRow}>
              <SkeletonBlock width={38} height={38} borderRadius={10} />
              <View style={styles.lines}>
                <View style={styles.lineHeaderRow}>
                  <SkeletonBlock width="44%" height={18} borderRadius={7} />
                  <SkeletonBlock
                    width={82}
                    height={22}
                    borderRadius={radii.pill}
                  />
                </View>
                <SkeletonBlock width="58%" height={14} borderRadius={7} />
              </View>
            </View>
          ) : variant === "lead" ? (
            <View style={styles.lines}>
              <View style={styles.leadHeaderRow}>
                <SkeletonBlock width="35%" height={18} borderRadius={7} />
                <SkeletonBlock
                  width={82}
                  height={22}
                  borderRadius={radii.pill}
                />
              </View>
              <View style={styles.leadHeaderRow}>
                <SkeletonBlock width="42%" height={14} borderRadius={7} />
                <SkeletonBlock width={68} height={20} borderRadius={6} />
              </View>
              <View style={styles.leadDivider} />
              <View style={styles.leadHeaderRow}>
                <SkeletonBlock width="42%" height={14} borderRadius={7} />
                <SkeletonBlock width="42%" height={14} borderRadius={7} />
              </View>
            </View>
          ) : (
            <View style={styles.lines}>
              <View style={styles.lineHeaderRow}>
                <SkeletonBlock width="35%" height={18} borderRadius={7} />
                <SkeletonBlock
                  width={82}
                  height={22}
                  borderRadius={radii.pill}
                />
              </View>
              <SkeletonBlock width="86%" height={14} borderRadius={7} />
              <SkeletonBlock width="42%" height={14} borderRadius={7} />
            </View>
          )}
        </SkeletonCard>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 12,
  },
  card: {
    paddingVertical: 14,
  },
  scheduleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  lines: {
    flex: 1,
    gap: 10,
  },
  lineHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  leadHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  leadDivider: {
    height: 1,
    backgroundColor: "#F2F4F7",
    marginVertical: 2,
  },
});
