import { ScrollView, StyleSheet, View } from "react-native";

import { ThemedText } from "@/shared/ui/ThemedText";
import { AdminChip, AdminField } from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors } from "@/theme";

import type { AnnouncementDraftErrors } from "../domain/announcement.types";
import { ANNOUNCEMENT_TEMPLATES } from "../domain/announcementTemplates";

type AnnouncementContentFieldsProps = {
  title: string;
  body: string;
  maxTitleLength: number;
  maxBodyLength: number;
  templateId: string | null;
  errors: AnnouncementDraftErrors;
  showErrors: boolean;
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
  onChangeTitle,
  onChangeBody,
  onApplyTemplate,
}: AnnouncementContentFieldsProps) {
  return (
    <View style={styles.wrap}>
      <View style={styles.templates}>
        <ThemedText type="bodySmall" themeColor="textSecondary">
          Mẫu nội dung
        </ThemedText>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.templateRow}
          keyboardShouldPersistTaps="handled"
        >
          {ANNOUNCEMENT_TEMPLATES.map((template) => (
            <AdminChip
              key={template.id}
              label={template.label}
              selected={templateId === template.id}
              onPress={() => onApplyTemplate(template.id)}
            />
          ))}
        </ScrollView>
      </View>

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
  templates: { gap: 6 },
  templateRow: { gap: 8, paddingRight: 8 },
  error: { color: Colors.light.error },
});
