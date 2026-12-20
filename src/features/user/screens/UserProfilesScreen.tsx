import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import type { RelationshipType } from "@/features/authentication/domain/auth.types";
import { Permission, useCan, useCanAny } from "@/features/authorization";
import type { PersonSimpleResponse } from "@/features/person";
import { relationshipLabel } from "@/features/person/domain/personViewModel";
import { usePeople } from "@/features/person/queries/personQueries";
import { useIsReadOnly } from "@/infrastructure/query/connectivity";
import { useDebounce } from "@/shared/hooks/useDebounce";
import { useScreenRefresh } from "@/infrastructure/query/useScreenRefresh";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import {
  AdminButton,
  AdminChip,
  AdminEmptyState,
  AdminListRow,
  AdminPickerField,
  AdminPickerSheet,
  AdminSectionHeader,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { UserListSkeleton } from "../components/UserSkeletons";
import { useToast } from "@/shared/ui/Toast";
import { LinkedPersonDetailSheet } from "../components/LinkedPersonDetailSheet";
import { Avatar, StatusChip, userAdminStyles } from "../components/UserAdministrationPrimitives";
import { useLinkUserProfile, useUser } from "../queries/userQueries";

import { userRelationships, useUserId } from "./userAdministrationShared";

function PeopleQueryBridge({
  search,
  onState,
}: {
  search?: string;
  onState: (state: {
    data: ReturnType<typeof usePeople>["data"];
    isPending: boolean;
    isFetching: boolean;
    refetch: ReturnType<typeof usePeople>["refetch"];
  }) => void;
}) {
  const query = usePeople({ search });
  useEffect(() => {
    onState({
      data: query.data,
      isPending: query.isPending,
      isFetching: query.isFetching,
      refetch: query.refetch,
    });
  }, [onState, query.data, query.isPending, query.isFetching, query.refetch]);
  return null;
}

export function UserProfilesScreen() {
  const userId = useUserId();
  const canReadUser = useCan(Permission.USER_READ);
  const canReadPeople = useCan(Permission.PERSON_READ);
  const canLinkProfile = useCanAny([
    Permission.USER_PERSON_CREATE,
    Permission.USER_PERSON_UPDATE,
  ]);
  const isReadOnly = useIsReadOnly();
  const user = useUser(userId, { enabled: canReadUser });
  const [personSearch, setPersonSearch] = useState("");
  const debouncedPersonSearch = useDebounce(personSearch, 300);
  const debouncedSearchTerm = useMemo(
    () => debouncedPersonSearch.trim() || undefined,
    [debouncedPersonSearch],
  );
  const [people, setPeople] = useState<{
    data: ReturnType<typeof usePeople>["data"];
    isPending: boolean;
    isFetching: boolean;
    refetch: ReturnType<typeof usePeople>["refetch"];
  }>({
    data: undefined,
    isPending: false,
    isFetching: false,
    refetch: async () => ({}) as never,
  });
  const toast = useToast();

  const linked: PersonSimpleResponse[] = user.data?.persons ?? [];
  const { refreshing, onRefresh } = useScreenRefresh([user, people]);
  const [personId, setPersonId] = useState<string>();
  const [relationship, setRelationship] =
    useState<RelationshipType>("GUARDIAN");
  const [personSheet, setPersonSheet] = useState(false);
  const [relationshipSheet, setRelationshipSheet] = useState(false);
  const [confirming, setConfirming] = useState(false);

  // Selected person for detail sheet
  const [selectedPerson, setSelectedPerson] =
    useState<PersonSimpleResponse | null>(null);

  const available = (people.data?.content ?? []).filter(
    (person: PersonSimpleResponse) =>
      !linked.some((item) => item.personId === person.personId),
  );
  const newlySelectedPerson =
    available.find((person) => person.personId === personId) ??
    (people.data?.content ?? []).find((person) => person.personId === personId);

  const create = useLinkUserProfile({
    onSuccess: async () => {
      toast.show({ message: "Đã liên kết hồ sơ", variant: "success" });
      setConfirming(false);
      setPersonId(undefined);
    },
    onError: () =>
      toast.show({ message: "Không thể liên kết hồ sơ", variant: "error" }),
  });

  return (
    <>
      {canReadPeople ? (
        <PeopleQueryBridge search={debouncedSearchTerm} onState={setPeople} />
      ) : null}
      <StackScreenLayout
      title="Hồ sơ liên kết"
      refreshing={refreshing}
      onRefresh={onRefresh}
    >
      <View style={styles.content}>
        <AdminSectionHeader title={`${linked.length} hồ sơ đã liên kết`} />
        {user.isPending ? (
          <UserListSkeleton count={3} />
        ) : linked.length === 0 ? (
          <AdminEmptyState message="Chưa có hồ sơ liên kết" />
        ) : (
          <View style={userAdminStyles.list}>
            {linked.map((person) => (
              <AdminListRow
                key={person.personId}
                leading={
                  <Avatar
                    name={person.fullName}
                    imageUrl={person.faceImagePath}
                  />
                }
                title={person.fullName}
                subtitle={person.position?.name}
                onPress={() => setSelectedPerson(person)}
                meta={
                  person.status ? (
                    <AdminChip
                      label={
                        person.status === "ACTIVE"
                          ? "Hoạt động"
                          : "Ngừng hoạt động"
                      }
                      tone={person.status === "ACTIVE" ? "success" : "neutral"}
                    />
                  ) : (
                    <StatusChip status={null} />
                  )
                }
              />
            ))}
          </View>
        )}
        {canLinkProfile ? (
          <>
            <AdminSectionHeader title="Thêm liên kết" />
            <AdminPickerField
              label="Hồ sơ"
              valueLabel={newlySelectedPerson?.fullName}
              placeholder="Chọn hồ sơ chưa liên kết"
              onPress={() => setPersonSheet(true)}
            />
            <AdminPickerField
              label="Mối quan hệ"
              valueLabel={relationshipLabel(relationship)}
              placeholder="Chọn mối quan hệ"
              onPress={() => setRelationshipSheet(true)}
            />
            <AdminButton requiresNetwork
              label="Liên kết hồ sơ"
              disabled={!personId || isReadOnly}
              onPress={() => setConfirming(true)}
            />
          </>
        ) : null}
        <AdminPickerSheet
          visible={personSheet}
          title="Chọn hồ sơ"
          searchable
          searchPlaceholder="Tìm kiếm hồ sơ theo tên hoặc mã..."
          searchValue={personSearch}
          onSearchChange={setPersonSearch}
          loading={people.isPending}
          options={available.map((person) => ({
            value: person.personId,
            label: person.fullName,
            description: person.personCode ?? undefined,
          }))}
          selectedValue={personId}
          onSelect={setPersonId}
          onClose={() => setPersonSheet(false)}
        />
        <AdminPickerSheet
          visible={relationshipSheet}
          title="Chọn mối quan hệ"
          searchable
          searchPlaceholder="Tìm kiếm mối quan hệ..."
          options={userRelationships.map((value) => ({
            value,
            label: relationshipLabel(value),
          }))}
          selectedValue={relationship}
          onSelect={(value) => setRelationship(value as RelationshipType)}
          onClose={() => setRelationshipSheet(false)}
        />
        <ConfirmationDialog requiresNetwork
          visible={confirming}
          title="Tạo liên kết hồ sơ?"
          description={`${newlySelectedPerson?.fullName ?? "Hồ sơ"} sẽ được liên kết với tài khoản theo quan hệ ${relationshipLabel(relationship).toLocaleLowerCase("vi-VN")}.`}
          confirmLabel="Tạo mới"
          pending={create.isPending}
          onCancel={() => setConfirming(false)}
          onConfirm={() =>
            create.mutate({
              userId: userId as string,
              personId: personId as string,
              relationshipType: relationship,
              active: true,
            })
          }
        />

        {/* Chi tiết hồ sơ liên kết & Popover đổi chức vụ */}
        <LinkedPersonDetailSheet
          person={selectedPerson}
          userId={userId}
          onClose={() => setSelectedPerson(null)}
        />
      </View>
    </StackScreenLayout>
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 20,
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 14,
  },
});
