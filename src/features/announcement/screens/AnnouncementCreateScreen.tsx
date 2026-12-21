import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { Checkbox } from "@/shared/ui/Checkbox";
import { DatePickerSheet } from "@/shared/ui/DatePickerSheet";
import { StepFlow, type StepFlowStep } from "@/shared/ui/StepFlow";
import { ThemedText } from "@/shared/ui/ThemedText";
import { TimePickerSheet } from "@/shared/ui/TimePickerSheet";
import { useToast } from "@/shared/ui/Toast";
import {
  AdminButton,
  AdminCard,
  AdminChip,
  AdminInfoBanner,
  adminStyles,
} from "@/shared/ui/admin/AdministrationPrimitives";

import { AnnouncementComposerForm } from "../components/AnnouncementComposerForm";
import { AUDIENCE_LABELS } from "../domain/announcementAudience";
import { buildPreviewWarnings } from "../domain/announcementPreviewWarnings";
import {
  SCHEDULE_RECIPIENT_WARNING,
  SCHEDULE_TIMEZONE_LABEL,
  scheduleYearRange,
  validateSchedule,
} from "../domain/announcementSchedule";
import { TARGET_TYPE_LABELS, targetKey } from "../domain/announcementTargets";
import { useAnnouncementComposer } from "../hooks/useAnnouncementComposer";
import {
  ANNOUNCEMENT_SCHEDULED_HREF,
  announcementDetailHref,
} from "../navigation/openAnnouncementComposer";

/** Global composer (stack screen) using 3-step StepFlow. */
export default function AnnouncementCreateScreen() {
  const router = useRouter();
  const toast = useToast();
  const composer = useAnnouncementComposer({ ensureGlobalSession: true });
  const { actions, draft, preview } = composer;

  const [step, setStep] = useState(0);
  const [scheduleOn, setScheduleOn] = useState(false);
  const [dateYmd, setDateYmd] = useState("");
  const [timeHm, setTimeHm] = useState("");
  const [pickerOpen, setPickerOpen] = useState<"date" | "time" | null>(null);
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  const scheduling = scheduleOn && composer.canSchedule;
  const needsConfirm = composer.confirmationReasons.length > 0;
  const warnings = useMemo(
    () => (preview ? buildPreviewWarnings(preview) : []),
    [preview],
  );

  const scopeReady =
    !composer.errors.targets &&
    (!composer.showAudienceSelector || !composer.errors.audiences) &&
    composer.canSend;
  const contentReady =
    !composer.errors.title &&
    !composer.errors.body &&
    composer.isOnline &&
    composer.cooldownSeconds === 0;
  const confirmReady =
    Boolean(preview) &&
    composer.isOnline &&
    composer.cooldownSeconds === 0 &&
    (!needsConfirm || composer.confirmChecked);

  const steps = useMemo<StepFlowStep[]>(
    () => [
      {
        key: "scope",
        label: "Phạm vi",
        canProceed: scopeReady,
        revisionKey: `${draft.targets.map(targetKey).join(",")}|${draft.audiences.join(",")}`,
        content: (
          <KeyboardAwareScrollView
            style={styles.stepScroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            bottomOffset={24}
            contentContainerStyle={styles.stepScrollContent}
          >
            <AnnouncementComposerForm
              composer={composer}
              variant="screen"
              step="scope"
            />
          </KeyboardAwareScrollView>
        ),
      },
      {
        key: "content",
        label: "Nội dung",
        canProceed: contentReady && !composer.isPreviewing,
        revisionKey: `${draft.title}|${draft.body}|${draft.urgent}`,
        onBeforeNext: () => actions.preview(),
        content: (
          <KeyboardAwareScrollView
            style={styles.stepScroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            bottomOffset={24}
            contentContainerStyle={styles.stepScrollContent}
          >
            <AnnouncementComposerForm
              composer={composer}
              variant="screen"
              step="content"
            />
          </KeyboardAwareScrollView>
        ),
      },
      {
        key: "confirm",
        label: "Xác nhận",
        canProceed: confirmReady,
        onBeforeNext: () => {
          if (!scheduling) return true;
          const check = validateSchedule(dateYmd, timeHm);
          if (!check.ok) {
            setScheduleError(check.message);
            return false;
          }
          setScheduleError(null);
          return true;
        },
        content: (
          <KeyboardAwareScrollView
            style={styles.stepScroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            bottomOffset={24}
            contentContainerStyle={[
              styles.stepScrollContent,
              styles.confirmBody,
            ]}
          >
            {composer.error ? (
              <AdminInfoBanner tone="warning">
                {composer.error.message}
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

            {warnings.map((warning) => (
              <AdminInfoBanner key={warning} tone="warning">
                {warning}
              </AdminInfoBanner>
            ))}

            <AdminCard style={styles.card}>
              <ThemedText type="featureLabel">Nội dung thông báo</ThemedText>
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
                        label={
                          dateYmd
                            ? dateYmd.split("-").reverse().join("/")
                            : "Chọn ngày"
                        }
                        onPress={() => setPickerOpen("date")}
                      />
                      <AdminChip
                        label={timeHm || "Chọn giờ"}
                        onPress={() => setPickerOpen("time")}
                      />
                    </View>
                    <ThemedText type="caption" themeColor="textSecondary">
                      Thời gian theo {SCHEDULE_TIMEZONE_LABEL}, không phụ thuộc
                      múi giờ thiết bị. Hẹn từ 1 phút đến 30 ngày tới.
                    </ThemedText>
                    <AdminInfoBanner tone="warning">
                      {SCHEDULE_RECIPIENT_WARNING}
                    </AdminInfoBanner>
                    {scheduleError ? (
                      <AdminInfoBanner tone="warning">
                        {scheduleError}
                      </AdminInfoBanner>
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
          </KeyboardAwareScrollView>
        ),
      },
    ],
    [
      actions,
      composer,
      confirmReady,
      contentReady,
      dateYmd,
      draft.audiences,
      draft.body,
      draft.targets,
      draft.title,
      draft.urgent,
      needsConfirm,
      scheduleError,
      scheduleOn,
      scheduling,
      scopeReady,
      timeHm,
      warnings,
    ],
  );

  const handleSubmit = async () => {
    if (scheduling) {
      const check = validateSchedule(dateYmd, timeHm);
      if (!check.ok) {
        setScheduleError(check.message);
        throw new Error(check.message);
      }
      const created = await actions.schedule(check.scheduledAt);
      if (!created) {
        throw new Error(
          composer.error?.message ?? "Không thể hẹn giờ gửi thông báo.",
        );
      }
      toast.show({ message: "Đã hẹn giờ gửi thông báo.", variant: "success" });
      router.replace(ANNOUNCEMENT_SCHEDULED_HREF);
      setTimeout(() => actions.reset(), 0);
      return;
    }

    const result = await actions.send();
    if (!result) {
      throw new Error(composer.error?.message ?? "Không thể gửi thông báo.");
    }
    toast.show({ message: "Đã gửi thông báo.", variant: "success" });
    if (result.announcementId) {
      router.replace(announcementDetailHref(result.announcementId));
    } else {
      router.replace("/notifications");
    }
    setTimeout(() => actions.reset(), 0);
  };

  const result = composer.result;

  return (
    <StackScreenLayout
      title="Tạo thông báo"
      scrollEnabled={false}
      refreshEnabled={false}
      contentContainerStyle={styles.content}
      onBackPress={() => {
        void actions.dismiss();
        if (router.canGoBack()) router.back();
        else router.replace("/notifications");
      }}
    >
      {result ? (
        <>
          <AdminInfoBanner>
            Thông báo trước đó đã được gửi thành công.
          </AdminInfoBanner>
          <AdminButton
            label="Xem thông báo đã gửi"
            variant="secondary"
            onPress={() => {
              const id = result.announcementId;
              actions.reset();
              router.replace(announcementDetailHref(id));
            }}
          />
        </>
      ) : composer.hasSession ? (
        <StepFlow
          steps={steps}
          currentStep={step}
          onStepChange={setStep}
          actionBarPlacement="screen"
          actionBarContainerStyle={styles.floatingActionBar}
          containerStyle={styles.stepFlowContainer}
          contentContainerStyle={styles.stepFlowContent}
          submitLabel="Lưu"
          submitting={composer.isSending || composer.isPreviewing}
          onSubmit={handleSubmit}
          confirmDialog={{
            title: scheduling ? "Xác nhận hẹn giờ gửi" : "Xác nhận gửi thông báo",
            description: scheduling
              ? "Thông báo sẽ được tự động gửi theo thời gian đã chọn."
              : "Thông báo sẽ được gửi ngay tới các người nhận trong phạm vi đã chọn.",
            confirmLabel: "Lưu",
          }}
        />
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
  content: {
    flex: 1,
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 0,
    gap: 16,
  },
  stepFlowContainer: { flex: 1 },
  stepFlowContent: { flex: 1 },
  stepScroll: { flex: 1 },
  stepScrollContent: { paddingBottom: 120 },
  floatingActionBar: { left: -16, right: -16, bottom: 0 },
  confirmBody: { gap: 16 },
  card: { gap: 8 },
  target: { gap: 2 },
  contentTitle: { fontWeight: "600" },
});
