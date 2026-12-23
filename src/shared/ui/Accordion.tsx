import type { ReactNode } from "react";
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { ChevronDown, ChevronUp } from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, radii } from "@/theme";

export type AccordionProps = {
  title: string;
  subtitle?: string | null;
  rightAccessory?: ReactNode;
  expanded: boolean;
  onToggle: () => void;
  children: ReactNode;
  testID?: string;
  style?: StyleProp<ViewStyle>;
  bodyStyle?: StyleProp<ViewStyle>;
};

export function Accordion({
  title,
  subtitle,
  rightAccessory,
  expanded,
  onToggle,
  children,
  testID,
  style,
  bodyStyle,
}: AccordionProps) {
  return (
    <View style={[styles.container, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ expanded }}
        onPress={onToggle}
        testID={testID}
        style={({ pressed }) => [styles.header, pressed && styles.headerPressed]}
      >
        <View style={styles.headerCopy}>
          <ThemedText type="title" style={styles.title}>
            {title}
          </ThemedText>
          {subtitle ? (
            <ThemedText
              type="bodySmall"
              themeColor="textSecondary"
              numberOfLines={2}
            >
              {subtitle}
            </ThemedText>
          ) : null}
        </View>
        {rightAccessory ? (
          <View style={styles.accessory}>{rightAccessory}</View>
        ) : null}
        <AppIcon
          icon={expanded ? <ChevronUp /> : <ChevronDown />}
          size={20}
          color={Colors.light.textSecondary}
        />
      </Pressable>
      {expanded ? <View style={[styles.body, bodyStyle]}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.light.divider,
    overflow: "hidden",
  },
  header: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  headerPressed: {
    backgroundColor: Colors.light.backgroundElement,
  },
  headerCopy: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 16,
    lineHeight: 22,
  },
  accessory: {
    marginRight: 2,
  },
  body: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.light.divider,
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 4,
  },
});
