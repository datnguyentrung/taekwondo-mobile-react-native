import { useEffect } from "react";
import { Image, StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, fontFamilies } from "@/theme";

const TBOT_AVATAR = require("../../../../assets/images/chibi/avatar-chatbot.png");

function TypingDot({ delayMs }: { delayMs: number }) {
  const reducedMotion = useReducedMotion();
  const translateY = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion) {
      translateY.value = 0;
      return;
    }
    translateY.value = withDelay(
      delayMs,
      withRepeat(
        withTiming(-4, { duration: 420, easing: Easing.inOut(Easing.sin) }),
        -1,
        true,
      ),
    );
  }, [delayMs, reducedMotion, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  return <Animated.View style={[styles.dot, animatedStyle]} />;
}

export function ChatTypingIndicator({
  peerName,
  statusMessage,
}: {
  peerName: string;
  statusMessage?: string | null;
}) {
  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Image source={TBOT_AVATAR} style={styles.avatar} resizeMode="cover" />
        <ThemedText type="bodySmall" style={styles.nameLabel}>
          {peerName}
        </ThemedText>
      </View>

      <View style={styles.statusRow}>
        <View style={styles.dotsRow}>
          <TypingDot delayMs={0} />
          <TypingDot delayMs={140} />
          <TypingDot delayMs={280} />
        </View>
        {statusMessage ? (
          <ThemedText type="bodySmall" style={styles.statusText}>
            {statusMessage}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    gap: 8,
    marginTop: 4,
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.light.backgroundElement,
  },
  nameLabel: {
    color: Colors.light.text,
    fontFamily: fontFamilies.robotoSemiBold,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 4,
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  statusText: {
    color: Colors.light.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: Colors.light.primary,
  },
});
