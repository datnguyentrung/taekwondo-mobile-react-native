import { useMemo } from "react";
import { StyleSheet, View } from "react-native";

import { AdminButton, AdminCard } from "@/shared/ui/admin/AdministrationPrimitives";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors } from "@/theme";

import { useAnnouncementAction } from "../hooks/useAnnouncementAction";
import type { AnnouncementSelectedTarget } from "../domain/announcement.types";
import type { PostUpdateSuggestion } from "../domain/postUpdateSuggestion";

const EMPTY_TARGETS: AnnouncementSelectedTarget[] = [];

type PostUpdateSuggestionCardProps = {
  suggestion: PostUpdateSuggestion | null;
  onDismiss: () => void;
  /** Called after the composer was opened (card is dismissed too). */
  onCompose?: () => void;
};

/**
 * "Đã cập nhật … Bạn có muốn thông báo…" card shown after a SUCCESSFUL update.
 * Renders nothing when the user cannot send to the target. Never auto-sends:
 * "Soạn thông báo" opens the contextual composer with the target locked and
 * the draft prefilled.
 */
export function PostUpdateSuggestionCard({
  suggestion,
  onDismiss,
  onCompose,
}: PostUpdateSuggestionCardProps) {
  const targets = useMemo(
    () => (suggestion ? [suggestion.target] : EMPTY_TARGETS),
    [suggestion],
  );
  const action = useAnnouncementAction({
    sourceScreen: suggestion?.sourceScreen ?? "post-update",
    targets,
    initialTitle: suggestion?.title,
    initialBody: suggestion?.body,
    enabled: Boolean(suggestion),
  });
  if (!suggestion || !action.canSend) return null;
  return (
    <View testID="post-update-suggestion">
    <AdminCard style={styles.card}>
      <ThemedText type="body" style={styles.title}>
        Đã cập nhật {suggestion.entityLabel}
      </ThemedText>
      <ThemedText type="bodySmall" themeColor="textSecondary">
        Bạn có muốn thông báo thay đổi này cho những người liên quan không?
      </ThemedText>
      <View style={styles.actions}>
        <View style={styles.actionCell}>
          <AdminButton label="Không gửi" variant="secondary" onPress={onDismiss} />
        </View>
        <View style={styles.actionCell}>
          <AdminButton
            label="Soạn thông báo"
            variant="primary"
            onPress={() => {
              action.open();
              onCompose?.();
              onDismiss();
            }}
          />
        </View>
      </View>
    </AdminCard>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 8, borderColor: Colors.light.primary, borderWidth: 1 },
  title: { fontWeight: "700", color: Colors.light.text },
  actions: { flexDirection: "row", gap: 12, marginTop: 4 },
  actionCell: { flex: 1 },
});
