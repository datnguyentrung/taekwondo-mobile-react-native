import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { ThemedText } from "@/shared/ui/ThemedText";
import {
  AdminButton,
  AdminField,
  AdminInfoBanner,
} from "@/shared/ui/admin/AdministrationPrimitives";

import {
  REVOKE_REASON_MAX,
  REVOKE_REASON_MIN,
  validateRevokeReason,
} from "../domain/announcementLifecycle";

type RevokeAnnouncementSheetProps = {
  visible: boolean;
  pending: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
};

/** Required reason (5-500 chars) + explicit warning before revoking. */
export function RevokeAnnouncementSheet({
  visible,
  pending,
  onClose,
  onConfirm,
}: RevokeAnnouncementSheetProps) {
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  const validation = validateRevokeReason(reason);

  const close = () => {
    if (pending) return;
    setReason("");
    setTouched(false);
    onClose();
  };

  const submit = () => {
    setTouched(true);
    if (!validation.ok) return;
    onConfirm(validation.reason);
  };

  return (
    <BottomSheetWindow
      visible={visible}
      title="Thu hồi thông báo"
      accessibilityLabel="Thu hồi thông báo"
      onClose={close}
      footer={
        <AdminButton requiresNetwork
          label="Xác nhận thu hồi"
          variant="danger"
          loading={pending}
          disabled={pending}
          onPress={submit}
        />
      }
    >
      <View style={styles.body}>
        <AdminInfoBanner tone="warning">
          Thu hồi sẽ ẩn thông báo khỏi hộp thư của người nhận và dừng các push
          chưa gửi. Push đã được gửi đi KHÔNG thể thu hồi và có thể vẫn hiển
          thị trên thiết bị của người nhận.
        </AdminInfoBanner>
        <AdminField
          label="Lý do thu hồi (bắt buộc)"
          value={reason}
          onChangeText={(value) => {
            setReason(value);
            setTouched(true);
          }}
          multiline
          placeholder="Ví dụ: Gửi nhầm lớp"
          helper={
            touched && !validation.ok
              ? validation.message
              : `${REVOKE_REASON_MIN}-${REVOKE_REASON_MAX} ký tự`
          }
        />
        <ThemedText type="caption" themeColor="textSecondary">
          {reason.trim().length}/{REVOKE_REASON_MAX}
        </ThemedText>
      </View>
    </BottomSheetWindow>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12 },
});
