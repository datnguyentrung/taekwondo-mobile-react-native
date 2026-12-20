import { useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";

import type { MarketingTeamMemberRole } from "@/contract/java-enums";
import type { PersonSimpleResponse } from "@/features/person";
import { userApi, type UserSimpleResponse } from "@/features/user";
import { DefaultHeaderActions } from "@/routes/navigation/components/DefaultHeaderActions";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import {
  AdminChip,
  AdminField,
  AdminInfoBanner,
  AdminPickerField,
  AdminPickerSheet,
  type PickerOption,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { useMarketingStore } from "../store/marketing.store";

type ActivePicker = "group" | "user" | "person" | null;

const ROLE_OPTIONS: readonly { value: MarketingTeamMemberRole; label: string }[] = [
  { value: "MEMBER", label: "Thành viên" },
  { value: "LEADER", label: "Trưởng nhóm" },
];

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

export function CreateMarketingStaffScreen({
  defaultGroupId,
  lockGroup = false,
}: {
  defaultGroupId?: string;
  lockGroup?: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const groups = useMarketingStore((s) => s.groups);
  const fetchGroups = useMarketingStore((s) => s.fetchGroups);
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

  useEffect(() => {
    if (groups.length === 0) {
      void fetchGroups();
    }
  }, [fetchGroups, groups.length]);

  const effectiveGroupId = useMemo(() => {
    if (lockGroup && defaultGroupId) {
      return defaultGroupId;
    }
    if (selectedGroupId && groups.some((g) => g.id === selectedGroupId)) {
      return selectedGroupId;
    }
    if (defaultGroupId && groups.some((g) => g.id === defaultGroupId)) {
      return defaultGroupId;
    }
    return groups[0]?.id ?? "";
  }, [defaultGroupId, groups, lockGroup, selectedGroupId]);

  useEffect(() => {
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
  }, [userSearch]);

  useEffect(() => {
    if (!selectedUserId) {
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
  }, [selectedUserId]);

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

  const personOptions = useMemo<PickerOption[]>(
    () => userPersons.map(formatPersonOption),
    [userPersons],
  );

  const selectedGroupLabel = useMemo(
    () => groups.find((g) => g.id === effectiveGroupId)?.name,
    [effectiveGroupId, groups],
  );

  const selectedUserLabel = useMemo(
    () => userOptions.find((u) => u.value === selectedUserId)?.label,
    [selectedUserId, userOptions],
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
      router.back();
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
    <StackScreenLayout
      title="Tạo mới nhân sự"
      rightActions={<DefaultHeaderActions />}
      contentContainerStyle={styles.scrollContent}
      floatingContent={
        <FloatingActionBar
          actions={[
            {
              label: "Thêm nhân sự",
              requiresNetwork: true,
              variant: "primary",
              disabled: !canSubmit,
              loading: isSubmitting,
              onPress: () => void handleSubmit(),
            },
          ]}
        />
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

        {lockGroup && defaultGroupId ? (
          <AdminField
            label="Nhóm Marketing"
            value={selectedGroupLabel ?? "Nhóm Marketing"}
            editable={false}
          />
        ) : (
          <AdminPickerField
            label="Nhóm Marketing"
            valueLabel={selectedGroupLabel}
            placeholder="Chọn nhóm Marketing"
            onPress={() => setActivePicker("group")}
          />
        )}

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

      {!lockGroup ? (
        <AdminPickerSheet
          visible={activePicker === "group"}
          title="Chọn nhóm Marketing"
          options={groupOptions}
          selectedValue={effectiveGroupId}
          onSelect={(value) => setSelectedGroupId(value)}
          onClose={() => setActivePicker(null)}
        />
      ) : null}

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
        onSelect={(value) => setSelectedUserId(value)}
        onClose={() => setActivePicker(null)}
      />

      <AdminPickerSheet
        visible={activePicker === "person"}
        title="Chọn hồ sơ cá nhân"
        options={personOptions}
        selectedValue={selectedPersonId}
        loading={isLoadingPersons}
        onSelect={(value) => setSelectedPersonId(value)}
        onClose={() => setActivePicker(null)}
      />
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 120,
  },
  formContainer: {
    gap: 16,
  },
  roleSection: {
    gap: 8,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
});
