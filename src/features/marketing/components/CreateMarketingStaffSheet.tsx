import { useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import type { MarketingTeamMemberRole } from "@/contract/java-enums";
import type { PersonSimpleResponse } from "@/features/person";
import { userApi, type UserSimpleResponse } from "@/features/user";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import {
  AdminButton,
  AdminChip,
  AdminInfoBanner,
  AdminPickerField,
  AdminPickerSheet,
  type PickerOption,
} from "@/shared/ui/admin/AdministrationPrimitives";
import type { MarketingGroup } from "../domain/marketing.types";
import { useMarketingStore } from "../store/marketing.store";

export type CreateMarketingStaffSheetProps = {
  visible: boolean;
  groups: readonly MarketingGroup[];
  defaultGroupId?: string;
  onClose: () => void;
  onCreated?: () => void;
};

type ActivePicker = "group" | "user" | "person" | null;

const ROLE_OPTIONS: readonly { value: MarketingTeamMemberRole; label: string }[] = [
  { value: "MEMBER", label: "Thành viên" },
  { value: "LEADER", label: "Trưởng nhóm" },
];

function formatPersonOption(person: PersonSimpleResponse): PickerOption {
  const description = [person.personCode, person.position?.name]
    .filter(Boolean)
    .join(" · ");
  return {
    value: person.personId,
    label: person.fullName?.trim() || person.personId,
    description: description || undefined,
  };
}

function formatUserOption(user: UserSimpleResponse): PickerOption {
  const fullName = user.persons?.[0]?.fullName?.trim();
  const label = fullName || user.phoneNumber || user.userId;
  const description = fullName && user.phoneNumber ? user.phoneNumber : undefined;
  return {
    value: user.userId,
    label,
    description,
  };
}

export function CreateMarketingStaffSheet({
  visible,
  groups,
  defaultGroupId,
  onClose,
  onCreated,
}: CreateMarketingStaffSheetProps) {
  const toast = useToast();
  const addStaffMember = useMarketingStore((s) => s.addStaffMember);

  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedPersonId, setSelectedPersonId] = useState("");
  const [role, setRole] = useState<MarketingTeamMemberRole>("MEMBER");
  const [activePicker, setActivePicker] = useState<ActivePicker>(null);

  const [users, setUsers] = useState<UserSimpleResponse[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [userPersons, setUserPersons] = useState<PersonSimpleResponse[]>([]);
  const [isLoadingPersons, setIsLoadingPersons] = useState(false);
  const [personsError, setPersonsError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Derive effective group without calling setState in an effect
  const effectiveGroupId = useMemo(() => {
    if (selectedGroupId && groups.some((g) => g.id === selectedGroupId)) {
      return selectedGroupId;
    }
    if (defaultGroupId && groups.some((g) => g.id === defaultGroupId)) {
      return defaultGroupId;
    }
    return groups[0]?.id ?? "";
  }, [defaultGroupId, groups, selectedGroupId]);

  // Fetch user accounts with debounce when sheet is open
  useEffect(() => {
    if (!visible) return;
    let isMounted = true;
    const timer = setTimeout(() => {
      setIsLoadingUsers(true);
      setUsersError(null);
      userApi
        .list({
          page: 0,
          size: 50,
          search: userSearch.trim() || undefined,
        })
        .then((res) => {
          if (!isMounted) return;
          setUsers(Array.isArray(res?.content) ? res.content : []);
        })
        .catch((err) => {
          if (!isMounted) return;
          setUsersError(
            err instanceof Error
              ? err.message
              : "Không thể tải danh sách tài khoản.",
          );
        })
        .finally(() => {
          if (isMounted) setIsLoadingUsers(false);
        });
    }, 250);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [userSearch, visible]);

  // Fetch linked persons when a user is selected
  useEffect(() => {
    if (!visible || !selectedUserId) {
      setSelectedPersonId("");
      setUserPersons([]);
      setPersonsError(null);
      setIsLoadingPersons(false);
      return;
    }

    let isActive = true;
    setSelectedPersonId("");
    setUserPersons([]);
    setPersonsError(null);
    setIsLoadingPersons(true);

    userApi
      .get(selectedUserId)
      .then((detail) => {
        if (!isActive) return;
        const persons = Array.isArray(detail?.persons) ? detail.persons : [];
        setUserPersons(persons);
        if (persons.length === 1) {
          setSelectedPersonId(persons[0].personId);
        } else if (persons.length >= 2) {
          setActivePicker("person");
        }
      })
      .catch((err) => {
        if (!isActive) return;
        setPersonsError(
          err instanceof Error
            ? err.message
            : "Không thể tải danh sách hồ sơ cá nhân.",
        );
      })
      .finally(() => {
        if (isActive) setIsLoadingPersons(false);
      });

    return () => {
      isActive = false;
    };
  }, [selectedUserId, visible]);

  const groupOptions = useMemo<PickerOption[]>(
    () =>
      groups.map((g) => ({
        value: g.id,
        label: g.name,
        description: `${g.memberCount} thành viên · Trưởng nhóm: ${g.leaderName}`,
      })),
    [groups],
  );

  const userOptions = useMemo<PickerOption[]>(
    () => users.map(formatUserOption),
    [users],
  );

  const selectedGroupLabel = useMemo(
    () => groups.find((g) => g.id === effectiveGroupId)?.name,
    [effectiveGroupId, groups],
  );

  const selectedUserLabel = useMemo(
    () => userOptions.find((u) => u.value === selectedUserId)?.label,
    [selectedUserId, userOptions],
  );

  const personOptions = useMemo<PickerOption[]>(
    () => userPersons.map(formatPersonOption),
    [userPersons],
  );

  const selectedPersonLabel = useMemo(
    () => personOptions.find((p) => p.value === selectedPersonId)?.label,
    [personOptions, selectedPersonId],
  );

  const canSubmit = Boolean(
    effectiveGroupId &&
      selectedUserId &&
      selectedPersonId &&
      !isLoadingPersons &&
      !isSubmitting,
  );

  const handleClose = () => {
    setActivePicker(null);
    onClose();
  };

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setIsSubmitting(true);
    try {
      await addStaffMember({
        teamId: effectiveGroupId,
        userId: selectedUserId,
        personId: selectedPersonId,
        role,
      });
      toast.show({
        message: "Đã thêm nhân sự vào đội ngũ",
        variant: "success",
      });
      setSelectedUserId("");
      setSelectedPersonId("");
      setUserPersons([]);
      setPersonsError(null);
      setRole("MEMBER");
      setUserSearch("");
      setActivePicker(null);
      onCreated?.();
      onClose();
    } catch (err) {
      toast.show({
        message:
          err instanceof Error
            ? err.message
            : "Không thể thêm nhân sự. Vui lòng thử lại.",
        variant: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <BottomSheetWindow
      visible={visible}
      title="Tạo mới nhân sự"
      accessibilityLabel="Tạo mới nhân sự"
      backdropAccessibilityLabel="Đóng tạo mới nhân sự"
      onClose={handleClose}
      footer={
        <AdminButton requiresNetwork
          label="Thêm nhân sự"
          variant="primary"
          disabled={!canSubmit}
          loading={isSubmitting}
          onPress={handleSubmit}
        />
      }
      overlay={
        <>
          <AdminPickerSheet
            visible={activePicker === "group"}
            title="Chọn nhóm Marketing"
            options={groupOptions}
            selectedValue={effectiveGroupId}
            presentation="inline"
            onSelect={(value) => setSelectedGroupId(value)}
            onClose={() => setActivePicker(null)}
          />
          <AdminPickerSheet
            visible={activePicker === "user"}
            title="Chọn nhân sự"
            options={userOptions}
            selectedValue={selectedUserId}
            searchable
            searchPlaceholder="Tìm theo tên hoặc số điện thoại..."
            searchValue={userSearch}
            onSearchChange={setUserSearch}
            loading={isLoadingUsers}
            presentation="inline"
            onSelect={(value) => setSelectedUserId(value)}
            onClose={() => setActivePicker(null)}
          />
          <AdminPickerSheet
            visible={activePicker === "person"}
            title="Chọn hồ sơ cá nhân"
            options={personOptions}
            selectedValue={selectedPersonId}
            loading={isLoadingPersons}
            presentation="inline"
            onSelect={(value) => setSelectedPersonId(value)}
            onClose={() => setActivePicker(null)}
          />
        </>
      }
    >
      <View style={styles.formContainer}>
        {groups.length === 0 ? (
          <AdminInfoBanner tone="warning">
            Chưa có nhóm Marketing nào. Vui lòng tạo nhóm Marketing trước khi thêm nhân sự.
          </AdminInfoBanner>
        ) : null}

        {usersError ? (
          <AdminInfoBanner tone="warning">{usersError}</AdminInfoBanner>
        ) : null}

        <AdminPickerField
          label="Nhóm Marketing"
          valueLabel={selectedGroupLabel}
          placeholder="Chọn nhóm Marketing"
          onPress={() => setActivePicker("group")}
        />

        <AdminPickerField
          label="Nhân sự"
          valueLabel={selectedUserLabel}
          placeholder="Chọn tài khoản nhân sự"
          onPress={() => setActivePicker("user")}
        />

        {selectedUserId ? (
          <>
            {personsError ? (
              <AdminInfoBanner tone="warning">{personsError}</AdminInfoBanner>
            ) : !isLoadingPersons && userPersons.length === 0 ? (
              <AdminInfoBanner tone="warning">
                Tài khoản này chưa liên kết hồ sơ cá nhân nào.
              </AdminInfoBanner>
            ) : null}

            <AdminPickerField
              label="Hồ sơ cá nhân"
              valueLabel={
                isLoadingPersons
                  ? "Đang tải hồ sơ cá nhân..."
                  : selectedPersonLabel
              }
              placeholder="Chọn hồ sơ cá nhân"
              onPress={() => {
                if (!isLoadingPersons && userPersons.length > 0) {
                  setActivePicker("person");
                }
              }}
            />
          </>
        ) : null}

        <View style={styles.roleSection}>
          <ThemedText type="featureLabel">Vai trò trong nhóm</ThemedText>
          <View style={styles.chipRow}>
            {ROLE_OPTIONS.map((opt) => (
              <AdminChip
                key={opt.value}
                label={opt.label}
                selected={role === opt.value}
                onPress={() => setRole(opt.value)}
              />
            ))}
          </View>
        </View>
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
  roleSection: {
    gap: 10,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
});
