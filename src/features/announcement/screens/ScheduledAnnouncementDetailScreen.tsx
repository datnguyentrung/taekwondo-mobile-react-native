import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Trash6 } from "reicon-react-native";

import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AppIcon } from "@/shared/ui/AppIcon";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { DatePickerSheet } from "@/shared/ui/DatePickerSheet";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { StatusBadge } from "@/shared/ui/StatusBadge";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors } from "@/theme";
import { TimePickerSheet } from "@/shared/ui/TimePickerSheet";
import { useToast } from "@/shared/ui/Toast";

import {
  AdminCard,
  AdminChip,
  AdminField,
  AdminInfoBanner,
  adminStyles,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { ScheduledAnnouncementDetailSkeleton } from "../components/AnnouncementSkeletons";

import { classifyAnnouncementError } from "../domain/announcementErrors";
import {
  formatAudiences,
  formatServerDateTime,
} from "../domain/announcementFormat";
import {
  SCHEDULED_STATUS_LABELS,
  SCHEDULED_STATUS_TONES,
  SCHEDULE_RECIPIENT_WARNING,
  SCHEDULE_TIMEZONE_LABEL,
  scheduleFailureLabel,
  scheduleYearRange,
  splitScheduledAt,
  validateSchedule,
} from "../domain/announcementSchedule";
import { announcementDetailHref } from "../navigation/openAnnouncementComposer";
import {
  useCancelScheduledAnnouncement,
  useDeleteScheduledAnnouncement,
  useScheduledAnnouncement,
  useUpdateScheduledAnnouncement,
} from "../queries/announcementQueries";

type Props = { scheduleId?: string };

/** View / edit (PUT) / cancel one scheduled announcement. */
export default function ScheduledAnnouncementDetailScreen({
  scheduleId,
}: Props) {
  const router = useRouter();
  const toast = useToast();
  const query = useScheduledAnnouncement(scheduleId);
  const update = useUpdateScheduledAnnouncement(scheduleId);
  const cancel = useCancelScheduledAnnouncement();
  const remove = useDeleteScheduledAnnouncement();
  const item = query.data;

  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [dateYmd, setDateYmd] = useState("");
  const [timeHm, setTimeHm] = useState("");
  const [picker, setPicker] = useState<"date" | "time" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const startEdit = () => {
    if (!item) return;
    const parts = splitScheduledAt(item.scheduledAt);
    setTitle(item.title);
    setBody(item.body);
    setDateYmd(parts.date);
    setTimeHm(parts.time);
    setError(null);
    setEditing(true);
  };

  const fail = (e: unknown, fallback: string) => {
    const classified = classifyAnnouncementError(e, fallback);
    toast.show({ message: classified.message, variant: "error" });
    if (classified.action === "REFETCH_DETAIL") {
      setEditing(false);
      void query.refetch();
    }
  };

  const save = () => {
    if (!item) return;
    if (!title.trim() || !body.trim()) {
      setError("Tiêu đề và nội dung không được để trống.");
      return;
    }
    const check = validateSchedule(dateYmd, timeHm);
    if (!check.ok) {
      setError(check.message);
      return;
    }
    setError(null);
    update.mutate(
      {
        title: title.trim(),
        body: body.trim(),
        urgent: item.urgent,
        targets: item.targets,
        audiences: item.audiences as never,
        scheduledAt: check.scheduledAt,
      },
      {
        onSuccess: () => {
          setEditing(false);
          toast.show({ message: "Đã cập nhật lịch gửi.", variant: "success" });
        },
        onError: (e) => fail(e, "Không thể cập nhật lịch gửi."),
      },
    );
  };

  const doCancel = () => {
    setConfirmCancel(false);
    if (!scheduleId) return;
    cancel.mutate(scheduleId, {
      onSuccess: () =>
        toast.show({ message: "Đã hủy lịch gửi.", variant: "success" }),
      onError: (e) => fail(e, "Không thể hủy lịch gửi."),
    });
  };

  const doDelete = () => {
    setConfirmDelete(false);
    if (!scheduleId) return;
    remove.mutate(scheduleId, {
      onSuccess: () => {
        toast.show({ message: "Đã xóa lịch gửi.", variant: "success" });
        router.back();
      },
      onError: (e) => fail(e, "Không thể xóa lịch gửi."),
    });
  };

  const showBar = Boolean(item && (item.canEdit || item.canCancel));

  return (
    <StackScreenLayout
      title="Thông báo hẹn giờ"
      refreshing={query.isRefetching}
      onRefresh={() => void query.refetch()}
      contentContainerStyle={styles.content}
      floatingContent={
        showBar && item ? (
          <FloatingActionBar
            actions={
              editing
                ? [
                    {
                      key: "back",
                      label: "Hủy chỉnh sửa",
                      variant: "outline",
                      disabled: update.isPending,
                      onPress: () => setEditing(false),
                      testID: "schedule-edit-discard",
                    },
                    {
                      key: "save",
                      label: "Lưu",
                      variant: "primary",
                      loading: update.isPending,
                      disabled: update.isPending,
                      onPress: save,
                      testID: "schedule-edit-save",
                    },
                  ]
                : [
                    ...(item.canEdit
                      ? [
                          {
                            key: "edit",
                            label: "Chỉnh sửa",
                            variant: "outline" as const,
                            onPress: startEdit,
                            testID: "schedule-edit-button",
                          },
                        ]
                      : []),
                    ...(item.canCancel
                      ? [
                          {
                            key: "cancel",
                            label: "Hủy lịch gửi",
                            variant: "primary" as const,
                            loading: cancel.isPending,
                            disabled: cancel.isPending,
                            onPress: () => setConfirmCancel(true),
                            testID: "schedule-cancel-button",
                          },
                        ]
                      : []),
                    {
                      key: "delete",
                      label: "",
                      accessibilityLabel: "Xóa lịch gửi",
                      requiresNetwork: true,
                      variant: "ghost" as const,
                      flex: 0,
                      style: styles.deleteIconButton,
                      icon: (
                        <AppIcon
                          icon={<Trash6 />}
                          size={28}
                          color={Colors.light.error}
                        />
                      ),
                      disabled: remove.isPending,
                      onPress: () => setConfirmDelete(true),
                      testID: "schedule-delete-button",
                    },
                  ]
            }
          />
        ) : undefined
      }
    >
      {!scheduleId || query.isError || (!query.isLoading && !item) ? (
        <AdminInfoBanner tone="warning">
          Không tải được thông báo hẹn giờ (có thể không tồn tại hoặc bạn không
          có quyền xem).
        </AdminInfoBanner>
      ) : query.isLoading && !item ? (
        <ScheduledAnnouncementDetailSkeleton />
      ) : item ? (
        <>
          <AdminCard style={styles.card}>
            <View style={adminStyles.chips}>
              <StatusBadge
                label={SCHEDULED_STATUS_LABELS[item.status] ?? item.status}
                tone={SCHEDULED_STATUS_TONES[item.status] ?? "neutral"}
              />
              {item.urgent ? <AdminChip label="Khẩn" tone="danger" /> : null}
            </View>
            {editing ? (
              <>
                <AdminField
                  label="Tiêu đề"
                  value={title}
                  onChangeText={setTitle}
                />
                <AdminField
                  label="Nội dung"
                  value={body}
                  onChangeText={setBody}
                  multiline
                />
                <View style={adminStyles.chips}>
                  <AdminChip
                    label={
                      dateYmd
                        ? dateYmd.split("-").reverse().join("/")
                        : "Chọn ngày"
                    }
                    onPress={() => setPicker("date")}
                  />
                  <AdminChip
                    label={timeHm || "Chọn giờ"}
                    onPress={() => setPicker("time")}
                  />
                </View>
                <ThemedText type="caption" themeColor="textSecondary">
                  Thời gian theo {SCHEDULE_TIMEZONE_LABEL}.
                </ThemedText>
                {error ? (
                  <AdminInfoBanner tone="warning">{error}</AdminInfoBanner>
                ) : null}
              </>
            ) : (
              <>
                <ThemedText type="title">{item.title}</ThemedText>
                <ThemedText type="body">{item.body}</ThemedText>
                <ThemedText type="bodySmall" themeColor="textSecondary">
                  Hẹn gửi: {formatServerDateTime(item.scheduledAt)}
                </ThemedText>
              </>
            )}
            <ThemedText type="bodySmall" themeColor="textSecondary">
              Nhóm nhận: {formatAudiences(item.audiences)} ·{" "}
              {item.targets.length} phạm vi
            </ThemedText>
            {item.executedAt ? (
              <ThemedText type="bodySmall" themeColor="textSecondary">
                Xử lý lúc: {formatServerDateTime(item.executedAt)}
              </ThemedText>
            ) : null}
            {item.canceledAt ? (
              <ThemedText type="bodySmall" themeColor="textSecondary">
                Đã hủy lúc: {formatServerDateTime(item.canceledAt)}
              </ThemedText>
            ) : null}
          </AdminCard>

          {item.status === "SCHEDULED" ? (
            <AdminInfoBanner>{SCHEDULE_RECIPIENT_WARNING}</AdminInfoBanner>
          ) : null}
          {item.status === "FAILED" ? (
            <AdminInfoBanner tone="warning">
              {scheduleFailureLabel(item.failureReason) ?? "Gửi thất bại."}
            </AdminInfoBanner>
          ) : null}
          {item.status === "SENT" && item.announcementId ? (
            <AdminCard style={styles.card}>
              <ThemedText
                type="linkPrimary"
                accessibilityRole="button"
                onPress={() =>
                  router.push(
                    announcementDetailHref(item.announcementId as string),
                  )
                }
              >
                Xem thông báo đã gửi
              </ThemedText>
            </AdminCard>
          ) : null}
        </>
      ) : null}

      <ConfirmationDialog requiresNetwork
        visible={confirmCancel}
        title="Hủy lịch gửi"
        description="Thông báo sẽ không được gửi. Bạn có thể tạo lại sau."
        confirmLabel="Hủy lịch"
        pending={cancel.isPending}
        onCancel={() => setConfirmCancel(false)}
        onConfirm={doCancel}
      />
      <ConfirmationDialog requiresNetwork
        visible={confirmDelete}
        title="Xóa lịch gửi"
        description="Lịch gửi sẽ bị xóa vĩnh viễn và không thể khôi phục."
        confirmLabel="Xóa"
        pending={remove.isPending}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={doDelete}
      />
      <DatePickerSheet
        visible={picker === "date"}
        title="Ngày gửi"
        value={dateYmd || undefined}
        {...scheduleYearRange()}
        onClose={() => setPicker(null)}
        onConfirm={(value) => {
          setDateYmd(value);
          setPicker(null);
        }}
      />
      <TimePickerSheet
        visible={picker === "time"}
        title="Giờ gửi"
        value={timeHm || undefined}
        onClose={() => setPicker(null)}
        onConfirm={(value) => {
          setTimeHm(value);
          setPicker(null);
        }}
      />
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  deleteIconButton: {
    width: 44,
    minWidth: 44,
    paddingHorizontal: 0,
    backgroundColor: "transparent",
    borderWidth: 0,
  },
  content: {
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 140,
    gap: 16,
  },
  card: { gap: 10 },
});
