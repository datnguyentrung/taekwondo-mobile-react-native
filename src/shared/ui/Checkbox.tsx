import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { Check } from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, radii } from "@/theme";

export type CheckboxProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
};

/** Visual box only (no touch handling) for rows that are selectable as a whole. */
export function CheckboxMark({ checked }: { checked: boolean }) {
  return (
    <View style={[styles.box, checked && styles.boxChecked]}>
      {checked ? (
        <AppIcon icon={<Check />} size={16} color={Colors.light.surface} />
      ) : null}
    </View>
  );
}

/**
 * Labelled checkbox row. The whole row is the touch target (>= 44px high) and
 * exposes `checkbox` role/state for assistive technology.
 */
export function Checkbox({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  testID,
  style,
}: CheckboxProps) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked, disabled }}
      disabled={disabled}
      onPress={() => onChange(!checked)}
      testID={testID}
      style={({ pressed }) => [
        styles.row,
        disabled && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}
    >
      <CheckboxMark checked={checked} />
      <View style={styles.copy}>
        <ThemedText type="body">{label}</ThemedText>
        {description ? (
          <ThemedText type="bodySmall" themeColor="textSecondary">
            {description}
          </ThemedText>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingVertical: 8,
  },
  box: {
    width: 24,
    height: 24,
    marginTop: 1,
    borderRadius: radii.sm,
    borderWidth: 1.5,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  boxChecked: {
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.primary,
  },
  copy: { flex: 1, gap: 2 },
  disabled: { opacity: 0.5 },
  pressed: { opacity: 0.78 },
});
