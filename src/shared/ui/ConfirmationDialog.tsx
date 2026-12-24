import type { ReactNode } from "react";
import { ActivityIndicator, Modal, Pressable, StyleSheet, View } from "react-native";

import { useNetworkBlocked } from "@/infrastructure/query/connectivity";
import { Colors, activeEffect, radii } from "@/theme";
import { ThemedText } from "./ThemedText";

type ConfirmationDialogProps = {
  visible: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  pending?: boolean;
  /** The confirmed action writes to the server; disabled while offline/read-only. */
  requiresNetwork?: boolean;
  confirmVariant?: "primary" | "danger";
  actionOrder?: "cancel-confirm" | "confirm-cancel";
  presentation?: "modal" | "inline";
  /** Single-action dialog: no cancel button, and tapping the backdrop does nothing. */
  hideCancel?: boolean;
  headerIcon?: ReactNode;
  children?: ReactNode;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ConfirmationDialog({
  visible,
  title,
  description,
  confirmLabel,
  cancelLabel = "Hủy",
  pending = false,
  requiresNetwork = false,
  confirmVariant = "primary",
  actionOrder = "cancel-confirm",
  presentation = "modal",
  hideCancel = false,
  headerIcon,
  children,
  onCancel,
  onConfirm,
}: ConfirmationDialogProps) {
  const offlineBlocked = useNetworkBlocked(requiresNetwork);
  const confirmBlocked = pending || offlineBlocked;
  const confirmColor =
    confirmVariant === "danger" ? Colors.light.error : Colors.light.primary;

  const cancelAction = (
    <Pressable
      key="cancel"
      accessibilityRole="button"
      accessibilityState={{ disabled: pending }}
      disabled={pending}
      onPress={onCancel}
      style={({ pressed }) => [
        styles.modalCancel,
        activeEffect(pressed, "pressed"),
      ]}
    >
      <ThemedText type="action" style={styles.modalCancelText}>
        {cancelLabel}
      </ThemedText>
    </Pressable>
  );

  const confirmAction = (
    <Pressable
      key="confirm"
      accessibilityRole="button"
      accessibilityState={{ busy: pending, disabled: confirmBlocked }}
      disabled={confirmBlocked}
      onPress={onConfirm}
      style={({ pressed }) => [
        styles.modalConfirm,
        { backgroundColor: confirmColor },
        offlineBlocked && !pending ? styles.confirmBlocked : null,
        activeEffect(pressed, "pressed"),
      ]}
    >
      {pending ? (
        <ActivityIndicator color={Colors.light.surface} />
      ) : (
        <ThemedText type="action" style={styles.modalConfirmText}>
          {confirmLabel}
        </ThemedText>
      )}
    </Pressable>
  );

  const actions = hideCancel
    ? [confirmAction]
    : actionOrder === "confirm-cancel"
      ? [confirmAction, cancelAction]
      : [cancelAction, confirmAction];

  const content = (
    <View
      testID={presentation === "inline" ? "confirmation-dialog" : undefined}
      style={styles.modalOverlay}
      pointerEvents="auto"
    >
      <Pressable
        testID="confirmation-dialog-backdrop"
        style={StyleSheet.absoluteFill}
        onPress={pending || hideCancel ? undefined : onCancel}
      />
      <View
        style={styles.modalCard}
        accessibilityViewIsModal
        accessibilityRole="alert"
      >
        {headerIcon}
        <ThemedText
          type="title"
          style={[styles.modalTitle, headerIcon ? styles.centeredText : null]}
        >
          {title}
        </ThemedText>
        <ThemedText
          type="bodySmall"
          style={[styles.modalDescription, headerIcon ? styles.centeredText : null]}
        >
          {description}
        </ThemedText>
        {children}
        <View style={styles.modalActions}>{actions}</View>
      </View>
    </View>
  );

  if (presentation === "inline") {
    return visible ? content : null;
  }

  return (
    <Modal
      testID="confirmation-dialog"
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      {content}
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(20, 20, 23, 0.54)",
    justifyContent: "center",
    padding: 24,
  },
  modalCard: {
    width: "100%",
    maxWidth: 360,
    alignSelf: "center",
    borderRadius: radii.md,
    backgroundColor: Colors.light.surface,
    padding: 20,
    gap: 12,
  },
  modalTitle: {
    color: Colors.light.text,
  },
  centeredText: {
    textAlign: "center",
  },
  modalDescription: {
    color: Colors.light.textSecondary,
  },
  modalActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 6,
  },
  modalCancel: {
    flex: 1,
    minHeight: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    alignItems: "center",
    justifyContent: "center",
  },
  modalCancelText: {
    color: Colors.light.text,
  },
  confirmBlocked: { opacity: 0.5 },
  modalConfirm: {
    flex: 1,
    minHeight: 48,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
  },
  modalConfirmText: {
    color: Colors.light.surface,
  },
});
