import { useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { Permission, useCan } from "@/features/authorization";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import {
  AdminButton,
  AdminEmptyState,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { getApiErrorMessage } from "@/infrastructure/http/httpError";
import {
  useCreateTrainingPlan,
  useTrainingPlanCourseCatalog,
} from "../queries/trainingPlanQueries";
import { TrainingPlanFormSheet } from "../components/TrainingPlanFormSheet";
import { TrainingPlanListSkeleton } from "../components/TrainingPlanSkeletons";
import { PlanCard } from "../components/PlanCard";

export function CourseTrainingPlansScreen() {
  const { courseId } = useLocalSearchParams<{ courseId: string }>();
  const router = useRouter();
  const toast = useToast();
  const query = useTrainingPlanCourseCatalog(courseId);
  const create = useCreateTrainingPlan();
  const canCreate = useCan(Permission.TRAINING_PLAN_CREATE);
  const [open, setOpen] = useState(false);

  return (
    <>
      <StackScreenLayout
        title="Gói học của khóa học"
        onRefresh={async () => {
          await query.refetch();
        }}
        refreshing={query.isRefetching}
        floatingContent={
          canCreate ? (
            <FloatingActionBar
              actions={[
                {
                  label: "Tạo gói học",
                  accessibilityLabel: "Tạo gói học",
                  variant: "primary",
                  onPress: () => setOpen(true),
                },
              ]}
            />
          ) : undefined
        }
      >
        <View
          style={[
            styles.content,
            canCreate ? styles.contentWithFloatingBar : styles.contentDefaultBottom,
          ]}
        >
          {query.isPending ? (
            <TrainingPlanListSkeleton count={3} />
          ) : query.isError ? (
            <AdminButton label="Thử lại" onPress={() => void query.refetch()} />
          ) : !query.data?.length ? (
            <AdminEmptyState message="Chưa có gói học." />
          ) : (
            query.data.map((plan) => (
              <PlanCard
                key={plan.trainingPlanId}
                plan={plan}
                onPress={() =>
                  router.push(
                    `/admin/training-plans/${plan.trainingPlanId}` as never,
                  )
                }
              />
            ))
          )}
        </View>
      </StackScreenLayout>
      <TrainingPlanFormSheet
        visible={open}
        courseId={courseId}
        submitting={create.isPending}
        onClose={() => setOpen(false)}
        onSubmit={async (request) => {
          try {
            await create.mutateAsync(request);
            setOpen(false);
          } catch (e) {
            toast.show({
              message: getApiErrorMessage(e, "Không thể tạo gói học."),
              variant: "error",
            });
          }
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 12,
    paddingHorizontal: 16,
    gap: 16,
  },
  contentWithFloatingBar: {
    paddingBottom: 140,
  },
  contentDefaultBottom: {
    paddingBottom: 32,
  },
});
