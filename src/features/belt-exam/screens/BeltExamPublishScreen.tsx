import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Permission, useCan } from "@/features/authorization";
import { useIsReadOnly } from "@/infrastructure/query/connectivity";
import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { SkeletonList } from "@/shared/ui/skeleton";

import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import { Colors, effects, radii } from "@/theme";

import { beltExamApi } from "../api/beltExamApi";

export default function BeltExamPublishScreen() {
  const canRead = useCan(Permission.BELT_EXAM_READ);
  const canUpdate = useCan(Permission.BELT_EXAM_UPDATE);
  const offline = useIsReadOnly();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["belt-exams", "publishable"],
    queryFn: () => beltExamApi.list({ page: 0, size: 50 }),
    enabled: canRead,
  });

  const exams = data?.content ?? [];

  const publishSingle = useMutation({
    mutationFn: (id: string) => beltExamApi.publish(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["belt-exams"] });
      toast.show({ message: "Đã công bố kết quả thi đai", variant: "success" });
    },
    onError: () => {
      toast.show({ message: "Không thể công bố kết quả", variant: "error" });
    },
  });

  const publishBatch = useMutation({
    mutationFn: (ids: string[]) => beltExamApi.publishBatch(ids),
    onSuccess: (res) => {
      setSelectedIds([]);
      void queryClient.invalidateQueries({ queryKey: ["belt-exams"] });
      toast.show({
        message: `Đã công bố ${res.length} kết quả thi đai`,
        variant: "success",
      });
    },
    onError: () => {
      toast.show({ message: "Công bố hàng loạt thất bại", variant: "error" });
    },
  });

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <StackScreenLayout title="Công bố kết quả thi đai">
      <ScrollView contentContainerStyle={styles.container}>
        {canUpdate && selectedIds.length > 0 ? (
          <Pressable
            disabled={publishBatch.isPending || offline}
            onPress={() => publishBatch.mutate(selectedIds)}
            style={styles.batchBtn}
          >
            <ThemedText style={styles.batchBtnText}>
              Công bố {selectedIds.length} kết quả đã chọn
            </ThemedText>
          </Pressable>
        ) : null}

        {isLoading ? (
          <SkeletonList count={4} gap={10} />
        ) : isError ? (
          <ThemedText onPress={() => void refetch()} style={styles.errorText}>
            Không tải được danh sách kỳ thi. Chạm để thử lại.
          </ThemedText>
        ) : exams.length === 0 ? (
          <ThemedText style={styles.emptyText}>
            Chưa có kết quả thi đai nào.
          </ThemedText>
        ) : (
          exams.map((exam) => {
            const isSelected = selectedIds.includes(exam.beltExamId);
            return (
              <View key={exam.beltExamId} style={styles.card}>
                <Pressable
                  onPress={() => toggleSelect(exam.beltExamId)}
                  style={styles.infoCol}
                >
                  <ThemedText style={styles.nameText}>
                    {exam.person?.fullName ?? "Học viên"} · {exam.type}
                  </ThemedText>
                  <ThemedText style={styles.metaText}>
                    Kết quả: {exam.result} · Ngày thi: {exam.examDate}
                    {isSelected ? " · [Đã chọn]" : ""}
                  </ThemedText>
                </Pressable>
                {canUpdate ? (
                  <Pressable
                    disabled={publishSingle.isPending || offline}
                    onPress={() => publishSingle.mutate(exam.beltExamId)}
                    style={styles.publishBtn}
                  >
                    <ThemedText style={styles.publishBtnText}>Công bố</ThemedText>
                  </Pressable>
                ) : null}
              </View>
            );
          })
        )}
      </ScrollView>
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12 },
  batchBtn: {
    backgroundColor: Colors.light.primary,
    borderRadius: radii.md,
    paddingVertical: 12,
    alignItems: "center",
  },
  batchBtnText: {
    color: Colors.light.surface,
    fontWeight: "700",
    fontSize: 14,
  },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.md,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    ...effects.card,
  },
  infoCol: { flex: 1, gap: 4 },
  nameText: { fontSize: 14, fontWeight: "700", color: Colors.light.text },
  metaText: { fontSize: 12, color: Colors.light.textSecondary },
  publishBtn: {
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.sm,
  },
  publishBtnText: {
    color: Colors.light.surface,
    fontSize: 12,
    fontWeight: "600",
  },
  errorText: {
    color: Colors.light.primary,
    textAlign: "center",
    marginTop: 24,
  },
  emptyText: {
    color: Colors.light.textSecondary,
    textAlign: "center",
    marginTop: 24,
  },
});
