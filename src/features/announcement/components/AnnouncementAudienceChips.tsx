import { Pressable, StyleSheet, View } from "react-native";
import { Check } from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, radii } from "@/theme";

import type { AnnouncementRequestableAudience } from "../api/announcement.dto";
import { AUDIENCE_LABELS } from "../domain/announcementAudience";

type AnnouncementAudienceChipsProps = {
  allowed: readonly AnnouncementRequestableAudience[];
  selected: readonly AnnouncementRequestableAudience[];
  onToggle: (audience: AnnouncementRequestableAudience) => void;
};

/** Pills with a check mark; only audiences allowed for the targets are shown. */
export function AnnouncementAudienceChips({
  allowed,
  selected,
  onToggle,
}: AnnouncementAudienceChipsProps) {
  return (
    <View style={styles.wrap}>
      {allowed.map((audience) => {
        const isSelected = selected.includes(audience);
        return (
          <Pressable
            key={audience}
            accessibilityRole="checkbox"
            accessibilityLabel={AUDIENCE_LABELS[audience]}
            accessibilityState={{ checked: isSelected }}
            onPress={() => onToggle(audience)}
            style={({ pressed }) => [
              styles.pill,
              isSelected && styles.pillSelected,
              pressed && styles.pressed,
            ]}
          >
            {isSelected ? (
              <AppIcon icon={<Check />} size={16} color={Colors.light.primary} />
            ) : null}
            <ThemedText
              type="featureLabel"
              style={isSelected ? styles.textSelected : styles.text}
            >
              {AUDIENCE_LABELS[audience]}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pill: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
  },
  pillSelected: {
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.primarySoft,
  },
  pressed: { opacity: 0.78 },
  text: { color: Colors.light.text },
  textSelected: { color: Colors.light.primary },
});
