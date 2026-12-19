import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, Pressable, StyleSheet, View } from "react-native";
import { Check } from "reicon-react-native";

import type { UserSimpleResponse } from "@/features/user/api/user.dto";
import { UserAccountList } from "@/features/user/components/UserAccountList";
import { getApiErrorMessage } from "@/infrastructure/http/httpError";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AppIcon } from "@/shared/ui/AppIcon";
import { StepFlow, type StepFlowStep } from "@/shared/ui/StepFlow";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import { AdminEmptyState } from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors, activeEffect, hexToRgba, radii } from "@/theme";

import { useAssignLeadMutation } from "../queries/crm.queries";

export function AssignLeadConsultantScreen({ leadId }: { leadId: string }) {
  const router = useRouter();
  const toast = useToast();
  const assignMutation = useAssignLeadMutation();

  const [selectedUser, setSelectedUser] = useState<UserSimpleResponse | null>(
    null,
  );
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);

  const selectedUserId = selectedUser?.userId ?? null;
  const userPersons = useMemo(
    () => selectedUser?.persons ?? [],
    [selectedUser],
  );

  const steps: StepFlowStep[] = useMemo(
    () => [
      {
        key: "user",
        label: "Chọn tài khoản",
        canProceed: Boolean(selectedUserId),
        revisionKey: selectedUserId,
        content: (
          <UserAccountList
            status="ACTIVE"
            selectedUserId={selectedUserId}
            onSelectUser={(user) => {
              setSelectedUser(user);
              setSelectedPersonId(null);
            }}
            contentContainerStyle={styles.listContent}
          />
        ),
      },
      {
        key: "person",
        label: "Chọn nhân sự",
        canProceed: Boolean(selectedUserId && selectedPersonId),
        content: (
          <View style={styles.stepContent}>
            <FlatList
              data={userPersons}
              keyExtractor={(person) => person.personId}
              style={styles.flatList}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              renderItem={({ item: person }) => {
                const selected = person.personId === selectedPersonId;
                const metaText = [person.personCode, person.position?.name]
                  .filter(Boolean)
                  .join(" · ");
                return (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setSelectedPersonId(person.personId)}
                    style={({ pressed }) => [
                      styles.optionCard,
                      selected ? styles.optionCardSelected : null,
                      activeEffect(pressed, "pressed"),
                    ]}
                  >
                    <View style={styles.optionCopy}>
                      <ThemedText type="featureLabel">
                        {person.fullName}
                      </ThemedText>
                      {metaText ? (
                        <ThemedText type="caption" style={styles.muted}>
                          {metaText}
                        </ThemedText>
                      ) : null}
                    </View>
                    {selected ? (
                      <AppIcon
                        icon={<Check />}
                        size={18}
                        color={Colors.light.primary}
                      />
                    ) : null}
                  </Pressable>
                );
              }}
              ListEmptyComponent={
                <AdminEmptyState message="Tài khoản này chưa liên kết hồ sơ nhân sự nào." />
              }
            />
          </View>
        ),
      },
    ],
    [selectedPersonId, selectedUserId, userPersons],
  );

  const handleSubmit = async () => {
    if (!leadId || !selectedUserId || !selectedPersonId) return;
    await assignMutation.mutateAsync({
      leadId,
      payload: {
        assignedUserId: selectedUserId,
        assignedPersonId: selectedPersonId,
      },
    });
    toast.show({
      message: "Đã cập nhật người phụ trách tư vấn.",
      variant: "success",
    });
    router.back();
  };

  return (
    <StackScreenLayout
      title="Phân công tư vấn"
      scrollEnabled={false}
      contentContainerStyle={styles.screenContent}
    >
      <StepFlow
        steps={steps}
        actionBarPlacement="screen"
        actionBarContainerStyle={styles.floatingActionBar}
        submitLabel="Lưu"
        submitting={assignMutation.isPending}
        containerStyle={styles.stepFlowContainer}
        contentContainerStyle={styles.stepFlowContent}
        confirmDialog={{
          title: "Xác nhận phân công",
          description: "Lưu người phụ trách tư vấn mới cho hồ sơ ghi danh này?",
          confirmLabel: "Lưu",
          cancelLabel: "Hủy",
        }}
        onSubmit={handleSubmit}
        getErrorMessage={(err) =>
          getApiErrorMessage(err, "Không thể cập nhật người phụ trách.")
        }
      />
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    flex: 1,
    paddingTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  stepFlowContainer: {
    flex: 1,
  },
  stepFlowContent: {
    flex: 1,
  },
  stepContent: {
    flex: 1,
    gap: 12,
  },
  flatList: {
    flex: 1,
  },
  listContent: {
    gap: 10,
    paddingBottom: 100,
  },
  floatingActionBar: {
    left: -16,
    right: -16,
    bottom: -16,
  },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
  },
  optionCardSelected: {
    borderColor: Colors.light.primary,
    backgroundColor: hexToRgba(Colors.light.primary, 0.06),
  },
  optionCopy: {
    flex: 1,
    gap: 2,
  },
  muted: {
    color: Colors.light.textSecondary,
  },
});
