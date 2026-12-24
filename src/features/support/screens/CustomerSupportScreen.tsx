import { useRouter, type Href } from "expo-router";
import { StyleSheet, View } from "react-native";

import { env } from "@/config/env";
import { useAuthSession } from "@/features/authentication";
import { DefaultHeaderActions } from "@/routes/navigation/components/DefaultHeaderActions";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { SupportContactMenu } from "@/shared/ui/SupportContactMenu";
import { useToast } from "@/shared/ui/Toast";
import { openSupportContact } from "@/shared/utils/openSupportContact";
import { Colors, Spacing, hexToRgba } from "@/theme";

import { SupportHeroSection } from "../components/SupportHeroSection";

export function CustomerSupportScreen() {
  const router = useRouter();
  const toast = useToast();
  const { activeContext, user } = useAuthSession();
  const displayName = (
    activeContext?.displayName ??
    user?.phoneNumber ??
    "HỘI VIÊN"
  ).toLocaleUpperCase("vi-VN");

  return (
    <StackScreenLayout
      title="Hỗ trợ khách hàng"
      rightActions={<DefaultHeaderActions />}
      contentContainerStyle={styles.content}
    >
      <View style={styles.heroBand}>
        <SupportHeroSection
          displayName={displayName}
          onPressChat={
            env.aiAssistantEnabled
              ? () => router.push("/chat/tbot" as Href)
              : undefined
          }
          onPressHotline={() => void openSupportContact("phone", toast)}
        />
      </View>

      <View style={styles.contactBand}>
        <SupportContactMenu />
      </View>
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: Spacing.five,
    gap: Spacing.three,
  },
  heroBand: {
    paddingTop: Spacing.three,
    paddingBottom: Spacing.four,
    paddingHorizontal: 20,
    gap: Spacing.three,
    backgroundColor: hexToRgba(Colors.light.primary, 0.02),
    experimental_backgroundImage: `linear-gradient(155deg, ${hexToRgba(Colors.light.primary, 0.045)} 0%, rgba(255, 197, 51, 0.035) 38%, ${hexToRgba(Colors.light.primary, 0.015)} 72%, ${Colors.light.background} 100%)`,
  },
  contactBand: {
    paddingHorizontal: 20,
  },
});
