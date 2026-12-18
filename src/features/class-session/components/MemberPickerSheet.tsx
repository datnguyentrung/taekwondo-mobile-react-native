import { useEffect, useMemo, useState } from "react";
import { FlatList, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";

import { Check } from "reicon-react-native";

import { useDebounce } from "@/shared/hooks/useDebounce";
import { AppIcon } from "@/shared/ui/AppIcon";
import {
  AdminEmptyState,
  AdminSearchField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { SegmentedControl } from "@/shared/ui/SegmentedControl";
import { ThemedText } from "@/shared/ui/ThemedText";
import { UserAvatar } from "@/shared/ui/UserAvatar";
import { Colors, radii } from "@/theme";

import type { SessionCoachOption } from "../api/class-session.dto";
import { useEligibleCoaches } from "../queries/classSessionQueries";

export interface MemberPickerItem {
  id: string;
  fullName: string;
  subtitle?: string | null;
  imageUrl?: string | null;
}

type MemberPickerSheetProps = {
  visible: boolean;
  role: "coach" | "student";
  courseId?: string;
  courseMembers: MemberPickerItem[];
  selectedIds: string[];
  allowExtra: boolean;
  onConfirm: (nextIds: string[], extraItems?: MemberPickerItem[]) => void;
  onClose: () => void;
};

export function MemberPickerSheet({
  visible,
  role,
  courseId,
  courseMembers,
  selectedIds,
  allowExtra,
  onConfirm,
  onClose,
}: MemberPickerSheetProps) {
  const [tab, setTab] = useState<"course" | "extra">("course");
  const [search, setSearch] = useState("");
  const [draftIds, setDraftIds] = useState<string[]>(selectedIds);
  const debounced = useDebounce(search, 250);
  const { height } = useWindowDimensions();

  useEffect(() => {
    if (visible) {
      setDraftIds(selectedIds);
      setTab("course");
      setSearch("");
    }
  }, [selectedIds, visible]);

  const extraQuery = useEligibleCoaches(
    courseId,
    debounced,
    visible && role === "coach" && allowExtra && tab === "extra",
  );

  const extraItems: MemberPickerItem[] = useMemo(
    () =>
      (extraQuery.data?.content ?? []).map((c: SessionCoachOption) => ({
        id: c.personId,
        fullName: c.fullName,
        subtitle: c.personCode ?? "HLV bổ sung",
      })),
    [extraQuery.data?.content],
  );

  const displayed = useMemo(() => {
    const source = tab === "course" ? courseMembers : extraItems;
    const q = search.trim().toLowerCase();
    if (!q || tab === "extra") return source;
    return source.filter(
      (m) =>
        m.fullName.toLowerCase().includes(q) ||
        (m.subtitle ?? "").toLowerCase().includes(q),
    );
  }, [courseMembers, extraItems, search, tab]);

  const toggle = (id: string) => {
    setDraftIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const selectAllCourse = () => {
    const ids = courseMembers.map((m) => m.id);
    setDraftIds((prev) => Array.from(new Set([...prev, ...ids])));
  };

  const unit = role === "coach" ? "HLV" : "học viên";

  return (
    <BottomSheetWindow
      visible={visible}
      title={role === "coach" ? "Chọn HLV" : "Chọn học viên"}
      heightRatio={0.8}
      scrollable={false}
      onClose={onClose}
      footer={
        <FloatingActionBar
          placement="sheet"
          actions={[
            {
              key: "confirm",
              label: `Xác nhận · ${draftIds.length} ${unit}`,
              variant: "primary",
              disabled: draftIds.length === 0,
              onPress: () => {
                onConfirm(draftIds, extraItems);
                onClose();
              },
            },
          ]}
        />
      }
    >
      <View style={styles.body}>
        {allowExtra && role === "coach" ? (
          <SegmentedControl
            value={tab}
            options={[
              { value: "course", label: "Trong khóa" },
              { value: "extra", label: "Bổ sung" },
            ]}
            onChange={setTab}
          />
        ) : null}
        <AdminSearchField
          value={search}
          onChangeText={setSearch}
          placeholder="Tìm theo tên..."
        />

        <View style={styles.summaryRow}>
          <ThemedText type="bodySmall" themeColor="textSecondary">
            Đã chọn {draftIds.length} {unit}
          </ThemedText>
          {tab === "course" && courseMembers.length > 0 ? (
            <Pressable onPress={selectAllCourse}>
              <ThemedText type="bodySmall" style={styles.selectAll}>
                Chọn tất cả
              </ThemedText>
            </Pressable>
          ) : null}
        </View>

        <FlatList
          style={{ height: Math.max(height * 0.56, 260) }}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          data={displayed}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => {
            const checked = draftIds.includes(item.id);
            return (
              <Pressable onPress={() => toggle(item.id)} style={styles.row}>
                <UserAvatar
                  name={item.fullName}
                  imageUrl={item.imageUrl}
                  size={38}
                />
                <View style={styles.info}>
                  <ThemedText type="body" numberOfLines={1}>
                    {item.fullName}
                  </ThemedText>
                  {item.subtitle ? (
                    <ThemedText type="caption" themeColor="textSecondary">
                      {item.subtitle}
                    </ThemedText>
                  ) : null}
                </View>
                <View style={[styles.checkBox, checked && styles.checkBoxChecked]}>
                  {checked ? (
                    <AppIcon icon={<Check />} size={14} color={Colors.light.surface} />
                  ) : null}
                </View>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <AdminEmptyState message={`Không tìm thấy ${unit} phù hợp.`} />
          }
        />
      </View>
    </BottomSheetWindow>
  );
}

const styles = StyleSheet.create({
  body: { gap: 10, paddingTop: 12 },
  listContent: { paddingBottom: 24 },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  selectAll: { color: Colors.light.primary, fontWeight: "700" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.light.divider,
  },
  info: { flex: 1, gap: 2 },
  checkBox: {
    width: 22,
    height: 22,
    borderRadius: radii.sm,
    borderWidth: 1.5,
    borderColor: Colors.light.divider,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.light.surface,
  },
  checkBoxChecked: {
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.primary,
  },
});
