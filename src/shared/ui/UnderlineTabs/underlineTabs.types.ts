import type { StyleProp, ViewStyle } from "react-native";

export interface UnderlineTabItem<T extends string = string> {
  value: T;
  label: string;
  count?: number;
  disabled?: boolean;
  accessibilityLabel?: string;
}

export interface UnderlineTabsProps<T extends string = string> {
  items: readonly UnderlineTabItem<T>[];

  value: T;
  onChange: (value: T) => void;

  mode?: "fixed" | "scrollable";
  indicatorWidth?: "tab" | "label";

  showDivider?: boolean;
  animated?: boolean;

  style?: StyleProp<ViewStyle>;
  testID?: string;
}
