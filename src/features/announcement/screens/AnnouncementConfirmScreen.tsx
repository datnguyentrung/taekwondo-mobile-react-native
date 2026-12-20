import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { Checkbox } from "@/shared/ui/Checkbox";
import { DatePickerSheet } from "@/shared/ui/DatePickerSheet";
import { TimePickerSheet } from "@/shared/ui/TimePickerSheet";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import {
  AdminCard,
  AdminChip,
  AdminInfoBanner,
  adminStyles,
} from "@/shared/ui/admin/AdministrationPrimitives";

import { RecipientStatsCard } from "../components/RecipientStatsCard";
import { AUDIENCE_LABELS } from "../domain/announcementAudience";
import {
  SCHEDULE_RECIPIENT_WARNING,
  SCHEDULE_TIMEZONE_LABEL,
  scheduleYearRange,
  validateSchedule,
} from "../domain/announcementSchedule";
import { buildPreviewWarnings } from "../domain/announcementPreviewWarnings";
import { TARGET_TYPE_LABELS, targetKey } from "../domain/announcementTargets";
import { useAnnouncementComposer } from "../hooks/useAnnouncementComposer";
import {
  ANNOUNCEMENT_CREATE_HREF,
  ANNOUNCEMENT_SCHEDULED_HREF,
  announcementDetailHref,
} from "../navigation/openAnnouncementComposer";

/** "Xác nhận gửi": review scope, recipient stats and content before sending. */
export default function AnnouncementConfirmScreen() {
  const router = useRouter();
  const toast = useToast();
  const composer = useAnnouncementComposer();
  const { actions, preview, draft } = composer;

  const leavingRef = useRef(false);
  const [scheduleOn, setScheduleOn] = useState(false);
  const [dateYmd, setDateYmd] = useState("");
  const [timeHm, setTimeHm] = useState("");
  const [pickerOpen, setPickerOpen] = useState<"date" | "time" | null>(null);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const scheduling = scheduleOn && composer.canSchedule;

  // Anything that invalidates the preview sends the user back to the editor.
  useEffect(() => {
    if (!leavingRef.current && !composer.result && !preview) {
      router.replace(ANNOUNCEMENT_CREATE_HREF);
    }
  }, [composer.result, preview, router]);

  const handleSchedule = async () => {
    const check = validateSchedule(dateYmd, timeHm);
    if (!check.ok) {
      setScheduleError(check.message);
      return;
    }
    setScheduleError(null);
    const created = await actions.schedule(check.scheduledAt);
    if (!created) return;
    toast.show({ message: "Đã hẹn giờ gửi thông báo.", variant: "success" });
    leavingRef.current = true;
    router.replace(ANNOUNCEMENT_SCHEDULED_HREF);
    setTimeout(() => actions.reset(), 0);
  };

  const handleSend = async () => {
    if (scheduling) {
      await handleSchedule();
      return;
    }
    const result = await actions.send();
    if (!result) return;
    toast.show({ message: "Đã gửi thông báo.", variant: "success" });
    leavingRef.current = true;
    if (result.announcementId) {
      router.replace(announcementDetailHref(result.announcementId));
    } else {
      router.replace("/notifications");
    }
    setTimeout(() => actions.reset(), 0);
  };

  const needsConfirm = composer.confirmationReasons.length > 0;
  const sendDisabled =
    composer.isSending ||
    !composer.isOnline ||
    composer.cooldownSeconds > 0 ||
    (needsConfirm && !composer.confirmChecked);
  const warnings = preview ? buildPreviewWarnings(preview) : [];

  return (
    <StackScreenLayout
      title="Xác nhận gửi"
      refreshEnabled={false}
      contentContainerStyle={styles.content}
      floatingContent={
        <FloatingActionBar
          actions={[
            {
              key: "back",
              label: "Quay lại",
              variant: "outline",
              disabled: composer.isSending,
              onPress: () => router.back(),
              testID: "announcement-confirm-back",
            },
            {
              key: "send",
              label: scheduling ? "Hẹn giờ gửi" : "Gửi thông báo",
              requiresNetwork: true,
              variant: "primary",
              loading: composer.isSending,
              disabled: sendDisabled,
              onPress: () => void handleSend(),
              testID: "announcement-confirm-send",
            },
          ]}
        />
      }
    >
      {preview ? (
        <>
          {composer.error ? (
            <AdminInfoBanner tone="warning">{composer.error.message}</AdminInfoBanner>
          ) : null}
          {!composer.isOnline ? (
            <AdminInfoBanner tone="warning">
              Không có kết nối mạng. Không thể gửi lúc này.
            </AdminInfoBanner>
          ) : null}

          <AdminCard style={styles.card}>
            <ThemedText type="featureLabel">Phạm vi gửi</ThemedText>
            {draft.targets.map((target) => (
              <View key={targetKey(target)} style={styles.target}>
                <ThemedText type="body">{target.displayName}</ThemedText>
                <ThemedText type="bodySmall" themeColor="textSecondary">
                  {TARGET_TYPE_LABELS[target.type]}
                  {target.subtitle ? ` · ${target.subtitle}` : ""}
                </ThemedText>
              </View>
            ))}
            <View style={adminStyles.chips}>
              {draft.audiences.map((audience) => (
                <AdminChip key={audience} label={AUDIENCE_LABELS[audience]} />
              ))}
              {draft.urgent ? <AdminChip label="Khẩn" tone="danger" /> : null}
            </View>
          </AdminCard>

          <RecipientStatsCard preview={preview} />

          {warnings.map((warning) => (
            <AdminInfoBanner key={warning} tone="warning">
              {warning}
            </AdminInfoBanner>
          ))}

          <AdminCard style={styles.card}>
            <ThemedText type="featureLabel">Nội dung</ThemedText>
            <ThemedText type="body" style={styles.contentTitle}>
              {draft.title.trim()}
            </ThemedText>
            <ThemedText type="bodySmall">{draft.body.trim()}</ThemedText>
          </AdminCard>

          {composer.canSchedule ? (
            <AdminCard style={styles.card}>
              <Checkbox
                checked={scheduleOn}
                onChange={setScheduleOn}
                label="Hẹn giờ gửi"
                testID="announcement-schedule-toggle"
              />
              {scheduleOn ? (
                <>
                  <View style={adminStyles.chips}>
                    <AdminChip
                      label={dateYmd ? dateYmd.split("-").reverse().join("/") : "Chọn ngày"}
                      onPress={() => setPickerOpen("date")}
                    />
                    <AdminChip
                      label={timeHm || "Chọn giờ"}
                      onPress={() => setPickerOpen("time")}
                    />
                  </View>
                  <ThemedText type="caption" themeColor="textSecondary">
                    Thời gian theo {SCHEDULE_TIMEZONE_LABEL}, không phụ thuộc múi giờ thiết bị. Hẹn từ 1 phút đến 30 ngày tới.
                  </ThemedText>
                  <AdminInfoBanner tone="warning">
                    {SCHEDULE_RECIPIENT_WARNING}
                  </AdminInfoBanner>
                  {scheduleError ? (
                    <AdminInfoBanner tone="warning">{scheduleError}</AdminInfoBanner>
                  ) : null}
                </>
              ) : null}
            </AdminCard>
          ) : null}

          {needsConfirm ? (
            <Checkbox
              checked={composer.confirmChecked}
              onChange={actions.setConfirmChecked}
              label={composer.confirmationText}
              testID="announcement-confirm-checkbox"
            />
          ) : null}
        </>
      ) : null}
      <DatePickerSheet
        visible={pickerOpen === "date"}
        title="Ngày gửi"
        value={dateYmd || undefined}
        {...scheduleYearRange()}
        onClose={() => setPickerOpen(null)}
        onConfirm={(value) => {
          setDateYmd(value);
          setPickerOpen(null);
        }}
      />
      <TimePickerSheet
        visible={pickerOpen === "time"}
        title="Giờ gửi"
        value={timeHm || undefined}
        onClose={() => setPickerOpen(null)}
        onConfirm={(value) => {
          setTimeHm(value);
          setPickerOpen(null);
        }}
      />
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 12, paddingHorizontal: 16, paddingBottom: 140, gap: 16 },
  card: { gap: 8 },
  target: { gap: 2 },
  contentTitle: { fontWeight: "600" },
});
