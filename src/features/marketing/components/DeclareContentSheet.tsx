import { useMemo, useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import {
  Check,
  ChevronDown,
  Link,
  Scan,
  User,
  Users2,
} from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, activeEffect, hexToRgba, radii, typography } from "@/theme";
import { CONTENT_TYPE_OPTIONS } from "../constants/marketing.constants";
import type { ContentPlatform, ContentType } from "../domain/marketing.types";
import { useMarketingStore } from "../store/marketing.store";

function detectPlatformFromUrl(url: string): ContentPlatform | null {
  const lower = url.toLowerCase();
  if (lower.includes("tiktok.com")) return "tiktok";
  if (lower.includes("youtube.com") || lower.includes("youtu.be")) return "youtube";
  if (lower.includes("facebook.com") || lower.includes("fb.watch")) return "facebook";
  return null;
}

export function DeclareContentSheet({
  visible,
  onClose,
  onSuccess,
}: {
  visible: boolean;
  onClose: () => void;
  onSuccess?: (title: string) => void;
}) {
  const staff = useMarketingStore((s) => s.staff);
  const declareContent = useMarketingStore((s) => s.declareContent);

  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [ownerId, setOwnerId] = useState(staff[0]?.id ?? "staff-1");
  const [participantIds, setParticipantIds] = useState<string[]>([]);
  const [contentType, setContentType] = useState<ContentType>("reel_shorts");
  const [note, setNote] = useState("");
  const [showOwnerPicker, setShowOwnerPicker] = useState(false);
  const [showParticipantsPicker, setShowParticipantsPicker] = useState(false);

  const detectedPlatform = useMemo(() => detectPlatformFromUrl(url), [url]);
  const selectedOwner = staff.find((s) => s.id === ownerId) ?? staff[0];
  const selectedParticipants = staff.filter((s) => participantIds.includes(s.id));

  const canSave = url.trim().length > 0;

  const handleResetAndClose = () => {
    setUrl("");
    setTitle("");
    setNote("");
    setParticipantIds([]);
    setShowOwnerPicker(false);
    setShowParticipantsPicker(false);
    onClose();
  };

  const handleSave = () => {
    if (!canSave) return;
    const platform = detectedPlatform ?? "facebook";
    const resolvedTitle =
      title.trim() ||
      (platform === "tiktok"
        ? "Video TikTok mới"
        : platform === "youtube"
          ? "YouTube Shorts mới"
          : "Bài đăng Facebook mới");

    const created = declareContent({
      url,
      title: resolvedTitle,
      platform,
      contentType,
      ownerId,
      participantIds,
    });
    handleResetAndClose();
    onSuccess?.(created.title);
  };

  const toggleParticipant = (id: string) => {
    if (id === ownerId) return;
    setParticipantIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <BottomSheetWindow
      visible={visible}
      title="Khai báo nội dung"
      onClose={handleResetAndClose}
      footer={
        <FloatingActionBar
          placement="sheet"
          actions={[
            {
              label: "Lưu nội dung",
              variant: "primary",
              disabled: !canSave,
              onPress: handleSave,
              style: styles.saveButton,
            },
          ]}
        />
      }
    >
      <View style={styles.form}>
        <View style={styles.fieldGroup}>
          <ThemedText type="featureLabel" style={styles.label}>
            Đường dẫn bài đăng *
          </ThemedText>
          <View style={styles.inputRow}>
            <TextInput
              value={url}
              onChangeText={setUrl}
              placeholder="Dán đường dẫn Facebook, TikTok..."
              placeholderTextColor={Colors.light.textSecondary}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              style={styles.textInputFlex}
            />
            <AppIcon icon={<Link />} size={18} color={Colors.light.textSecondary} />
          </View>
        </View>

        <View style={styles.detectBox}>
          <AppIcon
            icon={<Scan />}
            size={18}
            color={detectedPlatform ? Colors.light.success : Colors.light.text}
          />
          <View style={styles.detectCopy}>
            <ThemedText type="featureLabel" style={styles.detectTitle}>
              {detectedPlatform
                ? `Đã nhận diện nền tảng: ${detectedPlatform.toUpperCase()}`
                : "Tự nhận diện nội dung"}
            </ThemedText>
            <ThemedText type="bodySmall" style={styles.detectSub}>
              Nền tảng, tiêu đề, ảnh đại diện, ngày đăng nếu truy xuất được
            </ThemedText>
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <ThemedText type="featureLabel" style={styles.label}>
            Tiêu đề nội dung
          </ThemedText>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Nhập tiêu đề nếu cần bổ sung..."
            placeholderTextColor={Colors.light.textSecondary}
            style={styles.inputBox}
          />
        </View>

        <View style={styles.fieldGroup}>
          <ThemedText type="featureLabel" style={styles.label}>
            Người chịu trách nhiệm chính *
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            onPress={() => setShowOwnerPicker((prev) => !prev)}
            style={({ pressed }) => [
              styles.selectorRow,
              activeEffect(pressed, "pressed"),
            ]}
          >
            <View style={styles.selectorLeft}>
              <AppIcon icon={<User />} size={18} color={Colors.light.textSecondary} />
              <ThemedText type="bodySmall" style={styles.selectorValue}>
                {selectedOwner?.id === "staff-1" ? `Tôi (${selectedOwner.name})` : selectedOwner?.name}
              </ThemedText>
            </View>
            <AppIcon icon={<ChevronDown />} size={18} color={Colors.light.textSecondary} />
          </Pressable>
          {showOwnerPicker ? (
            <View style={styles.inlineDropdown}>
              {staff.map((member) => {
                const selected = member.id === ownerId;
                return (
                  <Pressable
                    key={member.id}
                    accessibilityRole="button"
                    onPress={() => {
                      setOwnerId(member.id);
                      setShowOwnerPicker(false);
                    }}
                    style={({ pressed }) => [
                      styles.dropdownOption,
                      selected && styles.dropdownOptionSelected,
                      activeEffect(pressed, "pressed"),
                    ]}
                  >
                    <ThemedText type="bodySmall">{member.name}</ThemedText>
                    {selected ? (
                      <AppIcon icon={<Check />} size={16} color={Colors.light.primary} />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </View>

        <View style={styles.fieldGroup}>
          <ThemedText type="featureLabel" style={styles.label}>
            Người tham gia
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            onPress={() => setShowParticipantsPicker((prev) => !prev)}
            style={({ pressed }) => [
              styles.selectorRow,
              activeEffect(pressed, "pressed"),
            ]}
          >
            <View style={styles.selectorLeft}>
              <ThemedText
                type="bodySmall"
                numberOfLines={1}
                style={
                  selectedParticipants.length > 0
                    ? styles.selectorValue
                    : styles.selectorPlaceholder
                }
              >
                {selectedParticipants.length > 0
                  ? selectedParticipants.map((p) => p.name).join(", ")
                  : "Chọn thành viên tham gia"}
              </ThemedText>
            </View>
            <AppIcon icon={<Users2 />} size={18} color={Colors.light.textSecondary} />
          </Pressable>
          {showParticipantsPicker ? (
            <View style={styles.inlineDropdown}>
              {staff
                .filter((m) => m.id !== ownerId)
                .map((member) => {
                  const selected = participantIds.includes(member.id);
                  return (
                    <Pressable
                      key={member.id}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: selected }}
                      onPress={() => toggleParticipant(member.id)}
                      style={({ pressed }) => [
                        styles.dropdownOption,
                        selected && styles.dropdownOptionSelected,
                        activeEffect(pressed, "pressed"),
                      ]}
                    >
                      <ThemedText type="bodySmall">{member.name}</ThemedText>
                      {selected ? (
                        <AppIcon icon={<Check />} size={16} color={Colors.light.primary} />
                      ) : null}
                    </Pressable>
                  );
                })}
            </View>
          ) : null}
        </View>

        <View style={styles.fieldGroup}>
          <ThemedText type="featureLabel" style={styles.label}>
            Loại nội dung
          </ThemedText>
          <View style={styles.chipsWrap}>
            {CONTENT_TYPE_OPTIONS.map((option) => {
              const selected = option.value === contentType;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => setContentType(option.value)}
                  style={({ pressed }) => [
                    styles.typeChip,
                    selected && styles.typeChipSelected,
                    activeEffect(pressed, "pressedScale"),
                  ]}
                >
                  <ThemedText
                    type="bodySmall"
                    style={selected ? styles.typeChipTextSelected : styles.typeChipText}
                  >
                    {option.label}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <ThemedText type="featureLabel" style={styles.label}>
            Ghi chú (không bắt buộc)
          </ThemedText>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Thông tin bổ sung..."
            placeholderTextColor={Colors.light.textSecondary}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
            style={[styles.inputBox, styles.multilineInput]}
          />
        </View>
      </View>
    </BottomSheetWindow>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 16,
    paddingBottom: 16,
  },
  fieldGroup: {
    gap: 8,
  },
  label: {
    color: Colors.light.text,
  },
  inputRow: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    backgroundColor: Colors.light.surface,
    borderRadius: radii.md,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: Colors.light.divider,
  },
  textInputFlex: {
    flex: 1,
    ...typography.bodySmall,
    color: Colors.light.text,
    paddingVertical: 10,
  },
  inputBox: {
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: Colors.light.surface,
    borderRadius: radii.md,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: Colors.light.divider,
    ...typography.bodySmall,
    color: Colors.light.text,
  },
  multilineInput: {
    minHeight: 84,
  },
  detectBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 12,
    borderRadius: radii.md,
    borderCurve: "continuous",
    backgroundColor: hexToRgba(Colors.light.divider, 0.16),
  },
  detectCopy: {
    flex: 1,
    gap: 2,
  },
  detectTitle: {
    color: Colors.light.text,
  },
  detectSub: {
    color: Colors.light.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  selectorRow: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingHorizontal: 14,
    backgroundColor: Colors.light.surface,
    borderRadius: radii.md,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: Colors.light.divider,
  },
  selectorLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minWidth: 0,
  },
  selectorValue: {
    color: Colors.light.text,
  },
  selectorPlaceholder: {
    color: Colors.light.textSecondary,
  },
  inlineDropdown: {
    borderRadius: radii.md,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
    overflow: "hidden",
  },
  dropdownOption: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.light.divider,
  },
  dropdownOptionSelected: {
    backgroundColor: hexToRgba(Colors.light.primary, 0.06),
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  typeChip: {
    minHeight: 38,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
    justifyContent: "center",
  },
  typeChipSelected: {
    borderColor: Colors.light.header,
    backgroundColor: Colors.light.header,
  },
  typeChipText: {
    color: Colors.light.text,
    fontSize: 13,
  },
  typeChipTextSelected: {
    color: Colors.light.surface,
    fontSize: 13,
    fontWeight: "600",
  },
  saveButton: {
    backgroundColor: Colors.light.header,
  },
});
