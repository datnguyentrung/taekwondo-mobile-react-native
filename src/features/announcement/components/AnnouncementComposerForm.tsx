import { useState } from "react";
import { StyleSheet, View } from "react-native";

import {
  AdminInfoBanner,
  AdminSwitchField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { ThemedText } from "@/shared/ui/ThemedText";

import type { AnnouncementTargetType } from "../api/announcement.dto";
import type { AnnouncementComposer } from "../hooks/useAnnouncementComposer";
import { useAnnouncementComposerStore } from "../store/announcementComposer.store";
import { AnnouncementAudienceChips } from "./AnnouncementAudienceChips";
import { AnnouncementContentFields } from "./AnnouncementContentFields";
import { AnnouncementTargetPickerSheet } from "./AnnouncementTargetPickerSheet";
import { AnnouncementTargetSelector } from "./AnnouncementTargetSelector";
import { ComposerSection } from "./ComposerSection";
import { LockedContextCard } from "./LockedContextCard";

type AnnouncementComposerFormProps = {
  composer: AnnouncementComposer;
  variant: "screen" | "sheet";
  step?: "scope" | "content";
};

/** Shared body of the full-screen composer and the contextual sheet. */
export function AnnouncementComposerForm({
  composer,
  variant,
  step,
}: AnnouncementComposerFormProps) {
  const [pickerType, setPickerType] = useState<AnnouncementTargetType | null>(
    null,
  );
  const { actions, draft, errors, showErrors } = composer;
  const pickerFilters = useAnnouncementComposerStore(
    (state) => state.session?.context.pickerFilters,
  );
  const isSheet = variant === "sheet";
  const showScopeStep = !step || step === "scope";
  const showContentStep = !step || step === "content";
  const showTargetSection = showScopeStep && !(composer.locked && isSheet);

  return (
    <View style={styles.form}>
      {!composer.isOnline ? (
        <AdminInfoBanner tone="warning">
          Không có kết nối mạng. Bản nháp được lưu trên máy; cần mạng để xem
          trước và gửi.
        </AdminInfoBanner>
      ) : null}

      {composer.error ? (
        <AdminInfoBanner tone="warning">
          {composer.error.message}
          {composer.cooldownSeconds > 0
            ? ` (thử lại sau ${composer.cooldownSeconds}s)`
            : ""}
        </AdminInfoBanner>
      ) : null}

      {composer.capabilities && !composer.canSend ? (
        <AdminInfoBanner tone="warning">
          Bạn không có quyền gửi thông báo cho phạm vi này.
        </AdminInfoBanner>
      ) : null}

      {composer.locked && isSheet ? (
        <LockedContextCard targets={draft.targets} />
      ) : null}

      {showTargetSection ? (
        <ComposerSection
          index="01"
          title="Phạm vi gửi"
          errorText={showErrors ? errors.targets : null}
        >
          <AnnouncementTargetSelector
            types={composer.selectableTargetTypes}
            activeType={composer.activeTargetType}
            targets={draft.targets}
            locked={composer.locked}
            onSelectType={actions.selectTargetType}
            onOpenPicker={setPickerType}
            onRemove={actions.removeTarget}
          />
        </ComposerSection>
      ) : null}

      {showScopeStep && composer.showAudienceSelector ? (
        <ComposerSection
          index={isSheet ? undefined : "02"}
          title={isSheet ? "Gửi cho" : "Nhóm người nhận"}
          errorText={showErrors ? errors.audiences : null}
        >
          <AnnouncementAudienceChips
            allowed={composer.allowedAudiences}
            selected={draft.audiences}
            onToggle={actions.toggleAudience}
          />
        </ComposerSection>
      ) : null}

      {showContentStep ? (
        <>
          <ComposerSection
            index={isSheet || step === "content" ? undefined : "03"}
            title="Nội dung thông báo"
          >
            <AnnouncementContentFields
              title={draft.title}
              body={draft.body}
              maxTitleLength={composer.limits.maxTitleLength}
              maxBodyLength={composer.limits.maxBodyLength}
              templateId={draft.templateId}
              errors={errors}
              showErrors={showErrors}
              pickerPresentation={isSheet ? "inline" : "modal"}
              onChangeTitle={actions.setTitle}
              onChangeBody={actions.setBody}
              onApplyTemplate={actions.applyTemplate}
            />
          </ComposerSection>

          {composer.canSendUrgent ? (
            <AdminSwitchField
              label="Thông báo khẩn"
              description="Hiển thị nổi bật và cần xác nhận trước khi gửi."
              value={draft.urgent}
              onValueChange={actions.setUrgent}
            />
          ) : composer.capabilities ? (
            <ThemedText type="bodySmall" themeColor="textSecondary">
              Bạn không có quyền gửi thông báo khẩn.
            </ThemedText>
          ) : null}
        </>
      ) : null}

      {showScopeStep && !composer.locked ? (
        <AnnouncementTargetPickerSheet
          visible={pickerType !== null}
          type={pickerType}
          selected={draft.targets}
          maxTargets={composer.limits.maxTargets}
          filters={pickerFilters}
          presentation={isSheet ? "inline" : "modal"}
          onToggle={actions.toggleTargetOption}
          onClose={() => setPickerType(null)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 18 },
});
