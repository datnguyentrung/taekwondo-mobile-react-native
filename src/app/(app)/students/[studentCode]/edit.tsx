import { useLocalSearchParams, useRouter } from "expo-router";

import { Permission } from "@/features/authorization";
import { PersonCreateSheet } from "@/features/person/components/PersonCreateSheet";
import { PersonDetailSkeleton } from "@/features/person/components/PersonSkeletons";
import { usePerson } from "@/features/person/queries/personQueries";
import { RequirePermission } from "@/routes/navigation/RequirePermission";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors } from "@/theme";
import { StyleSheet, View } from "react-native";

function PersonEditContent() {
  const router = useRouter();
  const { studentCode } = useLocalSearchParams<{ studentCode?: string }>();
  const personQuery = usePerson(studentCode);
  const person = personQuery.data;

  const handleClose = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/students");
    }
  };

  if (personQuery.isLoading && !person) {
    return (
      <StackScreenLayout title="Chỉnh sửa thông tin" onBackPress={handleClose}>
        <View style={styles.stateWrap}>
          <PersonDetailSkeleton />
        </View>
      </StackScreenLayout>
    );
  }

  if (!person) {
    return (
      <StackScreenLayout title="Chỉnh sửa thông tin" onBackPress={handleClose}>
        <View style={styles.stateWrap}>
          <ThemedText type="bodySmall" style={styles.emptyText}>
            Không tìm thấy thông tin để chỉnh sửa.
          </ThemedText>
        </View>
      </StackScreenLayout>
    );
  }

  const kind =
    person.position?.code?.toUpperCase() === "STUDENT" ? "student" : "coach";

  return (
    <PersonCreateSheet
      kind={kind}
      mode="edit"
      person={person}
      visible
      onClose={handleClose}
    />
  );
}

export default function StudentEditRoute() {
  return (
    <RequirePermission permission={Permission.PERSON_UPDATE}>
      <PersonEditContent />
    </RequirePermission>
  );
}

const styles = StyleSheet.create({
  stateWrap: {
    paddingHorizontal: 16,
    paddingTop: 12,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 200,
  },
  emptyText: {
    color: Colors.light.textSecondary,
  },
});
