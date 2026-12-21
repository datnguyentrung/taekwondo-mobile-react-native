import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/shared/ui/ThemedText";
import {
  AdminField,
  AdminPickerField,
  AdminPickerSheet,
  type PickerOption,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors } from "@/theme";

import type { AnnouncementDraftErrors } from "../domain/announcement.types";
import { ANNOUNCEMENT_TEMPLATES } from "../domain/announcementTemplates";

const TEMPLATE_OPTIONS: readonly PickerOption[] = ANNOUNCEMENT_TEMPLATES.map(
  (template) => ({
    value: template.id,
    label: template.label,
    description: template.title,
  }),
);

type AnnouncementContentFieldsProps = {
  title: string;
  body: string;
  maxTitleLength: number;
  maxBodyLength: number;
  templateId: string | null;
  errors: AnnouncementDraftErrors;
  showErrors: boolean;
  pickerPresentation?: "modal" | "inline";
  onChangeTitle: (value: string) => void;
  onChangeBody: (value: string) => void;
  onApplyTemplate: (templateId: string) => void;
};

export function AnnouncementContentFields({
  title,
  body,
  maxTitleLength,
  maxBodyLength,
  templateId,
  errors,
  showErrors,
  pickerPresentation = "modal",
  onChangeTitle,
  onChangeBody,
  onApplyTemplate,
}: AnnouncementContentFieldsProps) {
  const [templateSheetVisible, setTemplateSheetVisible] = useState(false);
  const selectedTemplate = useMemo(
    () => ANNOUNCEMENT_TEMPLATES.find((item) => item.id === templateId),
    [templateId],
  );

  return (
    <View style={styles.wrap}>
      <AdminPickerField
        label="Mẫu nội dung"
        valueLabel={selectedTemplate?.label}
        placeholder="Chọn mẫu nội dung"
        onPress={() => setTemplateSheetVisible(true)}
      />

      <AdminPickerSheet
        visible={templateSheetVisible}
        title="Chọn mẫu nội dung"
        options={TEMPLATE_OPTIONS}
        selectedValue={templateId ?? undefined}
        searchable
        searchPlaceholder="Tìm mẫu nội dung..."
        presentation={pickerPresentation}
        onSelect={onApplyTemplate}
        onClose={() => setTemplateSheetVisible(false)}
      />

      <AdminField
        label="Tiêu đề"
        value={title}
        onChangeText={onChangeTitle}
        placeholder="Nhập tiêu đề thông báo"
        helper={`${title.length}/${maxTitleLength}`}
      />
      {showErrors && errors.title ? (
        <ThemedText type="bodySmall" style={styles.error}>
          {errors.title}
        </ThemedText>
      ) : null}

      <AdminField
        label="Nội dung"
        value={body}
        onChangeText={onChangeBody}
        placeholder="Nhập nội dung thông báo"
        multiline
        helper={`${body.length}/${maxBodyLength}`}
      />
      {showErrors && errors.body ? (
        <ThemedText type="bodySmall" style={styles.error}>
          {errors.body}
        </ThemedText>
      ) : null}
      {showErrors && errors.placeholders ? (
        <ThemedText type="bodySmall" style={styles.error}>
          {errors.placeholders}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  error: { color: Colors.light.error },
});
