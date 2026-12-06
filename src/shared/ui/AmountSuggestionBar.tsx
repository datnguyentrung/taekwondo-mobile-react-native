import { useMemo } from "react";
import * as Haptics from "expo-haptics";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { KeyboardStickyView } from "react-native-keyboard-controller";

import { ThemedText } from "@/shared/ui/ThemedText";
import { formatNumberWithCommas, getAmountSuggestions } from "@/shared/utils/currency";
import { Colors, radii, typography } from "@/theme";

export type AmountSuggestionBarProps = {
  visible: boolean;
  amount: number;
  onSelectAmount: (amount: number) => void;
  presets?: readonly number[];
  min?: number;
  max?: number;
  limit?: number;
  sticky?: boolean;
  testID?: string;
};

/**
 * Keyboard-docked bar showing quick VND amount suggestion pills above the numeric keypad.
 */
export function AmountSuggestionBar({
  visible,
  amount,
  onSelectAmount,
  presets,
  min,
  max,
  limit,
  sticky = true,
  testID,
}: AmountSuggestionBarProps) {
  const { fontScale } = useWindowDimensions();
  const isLargeFontScale = fontScale > 1.2;

  const suggestions = useMemo(
    () => getAmountSuggestions(amount, { presets, min, max, limit }),
    [amount, presets, min, max, limit],
  );

  if (!visible || suggestions.length === 0) {
    return null;
  }

  const shouldFillRow = suggestions.length === 3 && !isLargeFontScale;

  const chips = suggestions.map((item) => {
    const formatted = formatNumberWithCommas(item);
    return (
      <Pressable
        key={item}
        accessibilityRole="button"
        accessibilityLabel={`Chọn số tiền ${formatted} đồng`}
        hitSlop={{ top: 6, bottom: 6 }}
        onPress={() => {
          void Haptics.selectionAsync().catch(() => {});
          onSelectAmount(item);
        }}
        style={({ pressed }) => [
          styles.chip,
          shouldFillRow ? styles.chipFill : styles.chipCompact,
          pressed ? styles.chipPressed : null,
        ]}
      >
        <ThemedText
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          style={styles.chipText}
        >
          {formatted}
        </ThemedText>
      </Pressable>
    );
  });

  const bar = (
    <View style={styles.bar} testID={sticky ? undefined : testID}>
      {isLargeFontScale ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="always"
          contentContainerStyle={styles.scrollRow}
        >
          {chips}
        </ScrollView>
      ) : (
        <View style={styles.row}>{chips}</View>
      )}
    </View>
  );

  if (!sticky) {
    return bar;
  }

  return (
    <KeyboardStickyView
      offset={{ closed: 0, opened: 0 }}
      style={styles.stickyContainer}
      testID={testID}
    >
      {bar}
    </KeyboardStickyView>
  );
}

const styles = StyleSheet.create({
  stickyContainer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
  },
  bar: {
    width: "100%",
    backgroundColor: Colors.light.surface,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.light.divider,
    shadowColor: Colors.light.text,
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: -2 },
    shadowRadius: 4,
    elevation: 4,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  scrollRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  chip: {
    height: 40,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.surface,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
  },
  chipFill: {
    flex: 1,
  },
  chipCompact: {
    minWidth: 108,
    paddingHorizontal: 16,
  },
  chipPressed: {
    backgroundColor: Colors.light.primarySoft,
    borderColor: Colors.light.primaryPressed,
    transform: [{ scale: 0.97 }],
  },
  chipText: {
    ...typography.action,
    color: Colors.light.primaryPressed,
    fontVariant: ["tabular-nums"],
  },
});
