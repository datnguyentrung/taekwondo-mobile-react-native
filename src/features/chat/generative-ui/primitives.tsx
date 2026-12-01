import React, { createContext, useContext } from 'react';
import {
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { Colors, Spacing, fontFamilies, radii } from '@/theme';

export type UiTheme = {
  text: string;
  muted: string;
  surface: string;
  subtle: string;
  border: string;
  primary: string;
  primarySoft: string;
  onPrimary: string;
  danger: string;
  dangerSoft: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  info: string;
  infoSoft: string;
  dark: boolean;
};

type AppPalette = typeof Colors.light | typeof Colors.dark;

export function createUiTheme(
  palette: AppPalette = Colors.light,
  dark = false,
): UiTheme {
  return {
    text: palette.text,
    muted: palette.textSecondary,
    surface: palette.surface,
    subtle: palette.background,
    border: palette.divider,
    primary: palette.primary,
    primarySoft: palette.primarySoft,
    onPrimary: '#FFFFFF',
    danger: palette.error,
    dangerSoft: palette.errorSoft,
    success: palette.success,
    successSoft: palette.successSoft,
    warning: palette.warning,
    warningSoft: palette.warningSoft,
    info: palette.info,
    infoSoft: palette.infoSoft,
    dark,
  };
}

const defaultTheme = createUiTheme(Colors.light, false);
const ThemeContext = createContext<UiTheme>(defaultTheme);

export function ThemeProvider({
  children,
  theme,
}: {
  children: React.ReactNode;
  theme?: Partial<UiTheme>;
}) {
  // Không tự động theo dark mode của hệ điều hành; luôn bám sát theme của ứng dụng.
  const resolved = React.useMemo(
    () => ({ ...defaultTheme, ...theme }),
    [theme],
  );
  return (
    <ThemeContext.Provider value={resolved}>{children}</ThemeContext.Provider>
  );
}

export const useUiTheme = () => useContext(ThemeContext);

export type TxtKind =
  | 'h1'
  | 'h2'
  | 'h3'
  | 'title'
  | 'heading'
  | 'body'
  | 'strong'
  | 'button'
  | 'tableHeader'
  | 'tableCell'
  | 'small'
  | 'caption';

export function Txt({
  children,
  kind = 'body',
  style,
  lines,
  selectable,
}: {
  children: React.ReactNode;
  kind?: TxtKind;
  style?: TextStyle;
  lines?: number;
  selectable?: boolean;
}) {
  const t = useUiTheme();
  const types: Record<TxtKind, TextStyle> = {
    h1: {
      fontFamily: fontFamilies.robotoExtraBold,
      fontSize: 22,
      lineHeight: 30,
      fontWeight: '700',
    },
    h2: {
      fontFamily: fontFamilies.robotoSemiBold,
      fontSize: 20,
      lineHeight: 28,
      fontWeight: '600',
    },
    title: {
      fontFamily: fontFamilies.robotoSemiBold,
      fontSize: 20,
      lineHeight: 28,
      fontWeight: '600',
    },
    h3: {
      fontFamily: fontFamilies.robotoSemiBold,
      fontSize: 18,
      lineHeight: 26,
      fontWeight: '600',
    },
    heading: {
      fontFamily: fontFamilies.robotoSemiBold,
      fontSize: 18,
      lineHeight: 26,
      fontWeight: '600',
    },
    body: {
      fontFamily: fontFamilies.robotoRegular,
      fontSize: 16,
      lineHeight: 25,
      fontWeight: '400',
    },
    strong: {
      fontFamily: fontFamilies.robotoSemiBold,
      fontSize: 16,
      lineHeight: 25,
      fontWeight: '600',
    },
    button: {
      fontFamily: fontFamilies.robotoSemiBold,
      fontSize: 15,
      lineHeight: 22,
      fontWeight: '600',
    },
    tableHeader: {
      fontFamily: fontFamilies.robotoSemiBold,
      fontSize: 14,
      lineHeight: 22,
      fontWeight: '600',
    },
    tableCell: {
      fontFamily: fontFamilies.robotoRegular,
      fontSize: 14,
      lineHeight: 22,
      fontWeight: '400',
    },
    small: {
      fontFamily: fontFamilies.robotoRegular,
      fontSize: 14,
      lineHeight: 22,
      fontWeight: '400',
    },
    caption: {
      fontFamily: fontFamilies.robotoRegular,
      fontSize: 12.5,
      lineHeight: 18,
      fontWeight: '400',
      color: t.muted,
    },
  };

  return (
    <Text
      numberOfLines={lines}
      selectable={selectable}
      style={[{ color: t.text }, types[kind], style]}
    >
      {children}
    </Text>
  );
}

export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  const t = useUiTheme();
  return (
    <View
      style={[
        {
          width: '100%',
          minWidth: 0,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: t.border,
          borderRadius: radii.lg,
          padding: Spacing.three,
          gap: Spacing.twoAndHalf,
          backgroundColor: t.surface,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Button({
  label,
  onPress,
  disabled = false,
  variant = 'primary',
  selected,
  compact = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'plain';
  selected?: boolean;
  compact?: boolean;
}) {
  const t = useUiTheme();
  const isPrimary = variant === 'primary' || selected === true;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 48,
        maxWidth: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: compact ? Spacing.twoAndHalf : Spacing.three,
        paddingVertical: 10,
        borderRadius: compact ? radii.pill : 12,
        borderWidth: variant === 'plain' ? 0 : 1,
        borderColor: isPrimary ? t.primary : t.border,
        backgroundColor: isPrimary
          ? t.primary
          : variant === 'plain'
            ? 'transparent'
            : t.surface,
        opacity: disabled ? 0.45 : pressed ? 0.78 : 1,
      })}
    >
      <Txt
        kind="button"
        style={{
          color: isPrimary
            ? t.onPrimary
            : variant === 'plain'
              ? t.primary
              : t.text,
          textAlign: 'center',
        }}
      >
        {label}
      </Txt>
    </Pressable>
  );
}

export function Empty({ text = 'Chưa có dữ liệu.' }: { text?: string }) {
  return <Txt kind="caption">{text}</Txt>;
}

export function Heading({
  title,
  description,
}: {
  title?: string;
  description?: string;
}) {
  return (
    <>
      {!!title && <Txt kind="h3">{title}</Txt>}
      {!!description && <Txt kind="caption">{description}</Txt>}
    </>
  );
}

export function useOpenUrl() {
  const [error, setError] = React.useState('');
  return {
    error,
    open: async (url: string) => {
      setError('');
      try {
        if (!/^https?:\/\/[^\s]+$/i.test(url)) {
          throw new Error('Unsafe URL');
        }
        await Linking.openURL(url);
      } catch {
        setError('Không thể mở liên kết này.');
      }
    },
  };
}

export const layout = StyleSheet.create({
  column: { width: '100%', minWidth: 0, gap: Spacing.twoAndHalf },
  section: { width: '100%', minWidth: 0, gap: Spacing.three },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.two },
  grow: { flex: 1, minWidth: 0 },
});
