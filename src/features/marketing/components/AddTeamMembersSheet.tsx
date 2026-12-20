import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Check } from "reicon-react-native";

import { userApi, type UserSimpleResponse } from "@/features/user";
import { AppIcon } from "@/shared/ui/AppIcon";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import { UserAvatar } from "@/shared/ui/UserAvatar";
import {
  AdminEmptyState,
  AdminInfoBanner,
  AdminLoadingState,
  AdminSearchField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors, activeEffect, hexToRgba } from "@/theme";
import { marketingApi } from "../api/marketing.api";

export function AddTeamMembersSheet({
  visible,
  teamId,
  existingMemberUserIds,
  onAdded,
  onClose,
}: {
  visible: boolean;
  teamId: string;
  existingMemberUserIds: readonly string[];
  onAdded: () => Promise<void> | void;
  onClose: () => void;
}) {
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState<UserSimpleResponse[]>([]);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!visible) {
      setSearch("");
      setSelectedUserIds([]);
      setError(null);
      return;
    }

    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      setError(null);
      userApi
        .list({
          page: 0,
          size: 50,
          search: search.trim() || undefined,
        })
        .then((res) => {
          if (!active) return;
          setUsers(Array.isArray(res?.content) ? res.content : []);
        })
        .catch((err) => {
          if (!active) return;
          setError(
            err instanceof Error
              ? err.message
              : "Không thể tải danh sách nhân sự trung tâm.",
          );
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, visible]);

  const eligibleUsers = useMemo(() => {
    const existingSet = new Set(existingMemberUserIds);
    return users.filter(
      (u) =>
        !existingSet.has(u.userId) &&
        Array.isArray(u.persons) &&
        u.persons.length > 0,
    );
  }, [existingMemberUserIds, users]);

  const selectedUsers = useMemo(() => {
    const selectedSet = new Set(selectedUserIds);
    return eligibleUsers.filter((u) => selectedSet.has(u.userId));
  }, [eligibleUsers, selectedUserIds]);

  const handleClose = () => {
    if (submitting) return;
    setSearch("");
    setSelectedUserIds([]);
    setError(null);
    onClose();
  };

  const toggleUser = (userId: string) => {
    if (submitting) return;
    setSelectedUserIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId],
    );
  };

  const handleConfirm = async () => {
    if (selectedUsers.length === 0 || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      for (const user of selectedUsers) {
        const personId = user.persons[0]?.personId;
        if (!personId) continue;
        await marketingApi.addTeamMember(teamId, {
          userId: user.userId,
          personId,
          role: "MEMBER",
        });
      }
      toast.show({
        message: `Đã thêm ${selectedUsers.length} thành viên vào nhóm`,
        variant: "success",
      });
      setSelectedUserIds([]);
      setSearch("");
      await onAdded();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Không thể thêm thành viên. Vui lòng thử lại.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const buttonLabel =
    selectedUsers.length > 0
      ? `Thêm ${selectedUsers.length} thành viên`
      : "Thêm thành viên";

  return (
    <BottomSheetWindow
      visible={visible}
      title="Thêm thành viên"
      accessibilityLabel="Thêm thành viên"
      backdropAccessibilityLabel="Đóng thêm thành viên"
      keyboardAware
      onClose={handleClose}
      footer={
        <FloatingActionBar
          placement="sheet"
          actions={[
            {
              label: buttonLabel,
              requiresNetwork: true,
              variant: "primary",
              disabled: selectedUsers.length === 0 || submitting,
              loading: submitting,
              onPress: () => void handleConfirm(),
            },
          ]}
        />
      }
    >
      <View style={styles.content}>
        <ThemedText type="caption" style={styles.subtitle}>
          Chọn nhân sự của trung tâm vào nhóm
        </ThemedText>

        <AdminSearchField
          value={search}
          onChangeText={setSearch}
          placeholder="Tìm tên nhân sự..."
          clearButtonMode="while-editing"
        />

        {error ? <AdminInfoBanner tone="warning">{error}</AdminInfoBanner> : null}

        {loading ? (
          <AdminLoadingState />
        ) : eligibleUsers.length === 0 ? (
          <AdminEmptyState
            message={
              search.trim()
                ? "Không tìm thấy nhân sự phù hợp."
                : "Không còn nhân sự đủ điều kiện để thêm vào nhóm."
            }
          />
        ) : (
          <View style={styles.list}>
            {eligibleUsers.map((user, idx) => {
              const displayName =
                user.persons[0]?.fullName?.trim() ||
                user.phoneNumber ||
                user.userId;
              const isSelected = selectedUserIds.includes(user.userId);

              return (
                <Pressable
                  key={user.userId}
                  accessibilityRole="checkbox"
                  accessibilityLabel={displayName}
                  accessibilityState={{ checked: isSelected, disabled: submitting }}
                  disabled={submitting}
                  onPress={() => toggleUser(user.userId)}
                  style={({ pressed }) => [
                    styles.row,
                    idx > 0 && styles.rowBorder,
                    activeEffect(pressed, "pressedHighlight"),
                  ]}
                >
                  <UserAvatar name={displayName} mode="initials" size={40} />
                  <View style={styles.rowCopy}>
                    <ThemedText type="featureLabel" numberOfLines={1}>
                      {displayName}
                    </ThemedText>
                    <ThemedText type="caption" style={styles.subtitle}>
                      Marketing · Có thể thêm
                    </ThemedText>
                  </View>
                  <View
                    style={[
                      styles.checkbox,
                      isSelected ? styles.checkboxSelected : styles.checkboxUnselected,
                    ]}
                  >
                    {isSelected ? (
                      <AppIcon
                        icon={<Check />}
                        size={13}
                        color={Colors.light.surface}
                      />
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>
    </BottomSheetWindow>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 4,
    paddingBottom: 16,
    gap: 14,
  },
  subtitle: {
    color: Colors.light.textSecondary,
  },
  list: {
    marginTop: 2,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    minHeight: 60,
  },
  rowBorder: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: hexToRgba(Colors.light.divider, 0.8),
  },
  rowCopy: {
    flex: 1,
    gap: 2,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxSelected: {
    backgroundColor: Colors.light.primary,
  },
  checkboxUnselected: {
    borderWidth: 1.5,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
  },
});
