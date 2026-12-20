import { useMemo } from "react";
import { useNetworkBlocked } from "@/infrastructure/query/connectivity";
import { Pressable, StyleSheet } from "react-native";
import { Bullhorn } from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, radii } from "@/theme";

import type { AnnouncementTargetType } from "../api/announcement.dto";
import type {
  AnnouncementComposerContext,
  AnnouncementComposerMode,
  AnnouncementSelectedTarget,
} from "../domain/announcement.types";
import { toTargetRefs } from "../domain/announcementTargets";
import { useAnnouncementTargetAccess } from "../hooks/useAnnouncementTargetAccess";
import { openAnnouncementComposer } from "../navigation/openAnnouncementComposer";

type AnnouncementActionButtonProps = {
  sourceScreen: string;
  targets: readonly AnnouncementSelectedTarget[];
  mode?: AnnouncementComposerMode;
  lockTargets?: boolean;
  allowedTargetTypes?: readonly AnnouncementTargetType[];
  initialTitle?: string;
  initialBody?: string;
  /** `icon` = 44x44 ghost glyph; `button` = labelled outline button. */
  variant?: "icon" | "button";
  label?: string;
  testID?: string;
};

/**
 * Entry point for host screens. Renders nothing unless the user has a send
 * permission AND `targets/validate` confirmed every target (one batched call).
 */
export function AnnouncementActionButton({
  sourceScreen,
  targets,
  mode = "CONTEXTUAL",
  lockTargets = true,
  allowedTargetTypes,
  initialTitle,
  initialBody,
  variant = "icon",
  label = "Gửi thông báo",
  testID,
}: AnnouncementActionButtonProps) {
  const refs = useMemo(() => toTargetRefs(targets), [targets]);
  const access = useAnnouncementTargetAccess(refs);
  const offlineBlocked = useNetworkBlocked(true);
  if (!access.canSend) return null;

  const context: AnnouncementComposerContext = {
    sourceScreen,
    mode,
    initialTargets: targets,
    allowedTargetTypes,
    lockTargets,
    initialTitle,
    initialBody,
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={testID}
      accessibilityState={{ disabled: offlineBlocked }}
      disabled={offlineBlocked}
      onPress={() => openAnnouncementComposer(context)}
      style={({ pressed }) => [
        variant === "icon" ? styles.icon : styles.button,
        offlineBlocked && { opacity: 0.4 },
        pressed && styles.pressed,
      ]}
    >
      <AppIcon icon={<Bullhorn />} size={22} color={Colors.light.primary} />
      {variant === "button" ? (
        <ThemedText type="action" style={styles.label}>
          {label}
        </ThemedText>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  icon: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  button: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 16,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: Colors.light.primary,
  },
  label: { color: Colors.light.primary },
  pressed: { opacity: 0.78 },
});
