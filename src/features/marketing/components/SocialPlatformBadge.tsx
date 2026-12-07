import { StyleSheet, View } from "react-native";
import { Instagram, MusicNote, VideoPlay } from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, radii } from "@/theme";
import type { SocialPlatform } from "../api/socialAccounts.api";

export const SOCIAL_PLATFORM_ORDER: readonly SocialPlatform[] = [
  "FACEBOOK",
  "TIKTOK",
  "INSTAGRAM",
  "YOUTUBE",
];

export const SOCIAL_PLATFORM_META: Record<
  SocialPlatform,
  {
    label: string;
    color: string;
    requiresExternalId: boolean;
    externalIdLabel: string;
    externalIdPlaceholder: string;
    tokenHint: string;
  }
> = {
  FACEBOOK: {
    label: "Facebook",
    color: "#1877F2",
    requiresExternalId: false,
    externalIdLabel: "Page ID (tùy chọn)",
    externalIdPlaceholder: "Để trống nếu tự nhận diện từ Page token",
    tokenHint: "Nhập Page Access Token có quyền pages_read_engagement và read_insights.",
  },
  TIKTOK: {
    label: "TikTok",
    color: "#111827",
    requiresExternalId: false,
    externalIdLabel: "Open ID (tùy chọn)",
    externalIdPlaceholder: "Để trống nếu tự nhận diện từ TikTok token",
    tokenHint: "Nhập Access Token của tài khoản TikTok đã cấp quyền user.info.basic và video.list.",
  },
  INSTAGRAM: {
    label: "Instagram",
    color: "#D62976",
    requiresExternalId: true,
    externalIdLabel: "Instagram Account ID *",
    externalIdPlaceholder: "VD: 17841400000000000",
    tokenHint: "Nhập Facebook User Token có quyền instagram_basic và instagram_manage_insights.",
  },
  YOUTUBE: {
    label: "YouTube",
    color: "#FF0000",
    requiresExternalId: true,
    externalIdLabel: "YouTube Channel ID *",
    externalIdPlaceholder: "VD: UCxxxxxxxxxxxxxxxxxxxxxx",
    tokenHint: "Nhập YouTube Data API key hoặc OAuth Access Token có quyền youtube.readonly.",
  },
};

export function SocialPlatformBadge({
  platform,
  shape = "rounded",
  size = 36,
}: {
  platform: SocialPlatform;
  shape?: "circle" | "rounded";
  size?: number;
}) {
  const meta = SOCIAL_PLATFORM_META[platform];
  const borderRadius = shape === "circle" ? size / 2 : radii.md;
  const iconSize = Math.round(size * 0.5);

  return (
    <View
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius,
          backgroundColor: meta.color,
        },
      ]}
    >
      {platform === "FACEBOOK" ? (
        <ThemedText
          type="title"
          style={[styles.facebookGlyph, { fontSize: Math.round(size * 0.54) }]}
        >
          f
        </ThemedText>
      ) : platform === "TIKTOK" ? (
        <AppIcon icon={<MusicNote />} size={iconSize} color={Colors.light.surface} />
      ) : platform === "INSTAGRAM" ? (
        <AppIcon icon={<Instagram />} size={iconSize} color={Colors.light.surface} />
      ) : (
        <AppIcon icon={<VideoPlay />} size={iconSize} color={Colors.light.surface} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: "center",
    justifyContent: "center",
    borderCurve: "continuous",
  },
  facebookGlyph: {
    color: Colors.light.surface,
    fontWeight: "800",
    includeFontPadding: false,
  },
});
