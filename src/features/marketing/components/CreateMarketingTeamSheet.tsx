import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { useToast } from "@/shared/ui/Toast";
import {
  AdminButton,
  AdminField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { useMarketingStore } from "../store/marketing.store";

export type CreateMarketingTeamSheetProps = {
  visible: boolean;
  onClose: () => void;
  onCreated?: () => void;
};

export function CreateMarketingTeamSheet({
  visible,
  onClose,
  onCreated,
}: CreateMarketingTeamSheetProps) {
  const toast = useToast();
  const createTeam = useMarketingStore((s) => s.createTeam);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const trimmedName = name.trim();
  const trimmedDescription = description.trim();
  const nameTooLong = trimmedName.length > 100;
  const descriptionTooLong = trimmedDescription.length > 500;
  const canSubmit =
    trimmedName.length > 0 &&
    !nameTooLong &&
    !descriptionTooLong &&
    !isSubmitting;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setIsSubmitting(true);
    try {
      await createTeam({
        name: trimmedName,
        description: trimmedDescription || undefined,
      });
      toast.show({
        message: "Đã tạo nhóm đội Marketing",
        variant: "success",
      });
      setName("");
      setDescription("");
      onCreated?.();
      onClose();
    } catch (err) {
      toast.show({
        message:
          err instanceof Error
            ? err.message
            : "Không thể tạo nhóm đội. Vui lòng thử lại.",
        variant: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <BottomSheetWindow
      visible={visible}
      title="Tạo mới nhóm đội"
      accessibilityLabel="Tạo mới nhóm đội"
      backdropAccessibilityLabel="Đóng tạo mới nhóm đội"
      onClose={onClose}
      footer={
        <AdminButton requiresNetwork
          label="Tạo nhóm đội"
          variant="primary"
          disabled={!canSubmit}
          loading={isSubmitting}
          onPress={handleSubmit}
        />
      }
    >
      <View style={styles.formContainer}>
        <AdminField
          label="Tên nhóm đội *"
          value={name}
          onChangeText={setName}
          placeholder="VD: Nhóm Tuyển sinh Văn Quán"
          helper={nameTooLong ? "Tên nhóm tối đa 100 ký tự." : undefined}
        />
        <AdminField
          label="Mô tả"
          value={description}
          onChangeText={setDescription}
          placeholder="Mô tả ngắn về nhiệm vụ nhóm (không bắt buộc)"
          multiline
          helper={descriptionTooLong ? "Mô tả tối đa 500 ký tự." : undefined}
        />
      </View>
    </BottomSheetWindow>
  );
}

const styles = StyleSheet.create({
  formContainer: {
    paddingTop: 16,
    paddingBottom: 24,
    gap: 16,
  },
});
