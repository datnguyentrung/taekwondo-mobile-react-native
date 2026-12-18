import { useRouter } from "expo-router";
import { StyleSheet } from "react-native";
import { KeyboardStickyView } from "react-native-keyboard-controller";

import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import {
  AdminButton,
  AdminInfoBanner,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";

import { AnnouncementComposerForm } from "../components/AnnouncementComposerForm";
import { useAnnouncementComposer } from "../hooks/useAnnouncementComposer";
import {
  ANNOUNCEMENT_CONFIRM_HREF,
  announcementDetailHref,
} from "../navigation/openAnnouncementComposer";

/** Global composer (stack screen). Also serves the legacy /admin/announcements route. */
export default function AnnouncementCreateScreen() {
  const router = useRouter();
  const composer = useAnnouncementComposer({ ensureGlobalSession: true });
  const { actions } = composer;

  const handlePreview = async () => {
    const ok = await actions.preview();
    if (ok) router.push(ANNOUNCEMENT_CONFIRM_HREF);
  };

  const busy = composer.isPreviewing || composer.isSending;
  const result = composer.result;

  return (
    <StackScreenLayout
      title="Tạo thông báo"
      keyboardAware
      refreshEnabled={false}
      contentContainerStyle={styles.content}
      onBackPress={() => {
        void actions.dismiss();
        if (router.canGoBack()) router.back();
        else router.replace("/notifications");
      }}
      floatingContent={
        <KeyboardStickyView offset={{ closed: 0, opened: 0 }} style={styles.stickyDock}>
          <FloatingActionBar
            placement="screen"
            containerStyle={styles.dockedActionBar}
            actions={[
              {
                key: "preview",
                label: "Xem trước người nhận",
                variant: "primary",
                loading: composer.isPreviewing,
                disabled:
                  busy ||
                  !composer.hasSession ||
                  !composer.isOnline ||
                  composer.cooldownSeconds > 0 ||
                  (composer.capabilities !== undefined && !composer.canSend),
                onPress: () => void handlePreview(),
                testID: "announcement-preview-button",
              },
            ]}
          />
        </KeyboardStickyView>
      }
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
        <AnnouncementComposerForm composer={composer} variant="screen" />
      ) : null}
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 12, paddingHorizontal: 16, paddingBottom: 140, gap: 16 },
  stickyDock: { position: "absolute", left: 0, right: 0, bottom: 0, zIndex: 20 },
  dockedActionBar: { position: "relative" },
});
