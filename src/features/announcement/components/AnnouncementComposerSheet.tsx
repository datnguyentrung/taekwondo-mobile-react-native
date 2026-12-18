import { router } from "expo-router";
import { useCallback } from "react";

import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import {
  FloatingActionBar,
  type FloatingActionItem,
} from "@/shared/ui/FloatingActionBar";

import { useAnnouncementComposer } from "../hooks/useAnnouncementComposer";
import {
  ANNOUNCEMENT_CONFIRM_HREF,
  ANNOUNCEMENT_CREATE_HREF,
} from "../navigation/openAnnouncementComposer";
import { AnnouncementComposerForm } from "./AnnouncementComposerForm";

/**
 * Contextual composer (bottom sheet, <= 80% height). Targets are locked by the
 * host screen; the user can switch to the full screen without losing state.
 */
export function AnnouncementComposerSheet() {
  const composer = useAnnouncementComposer();
  const { actions } = composer;

  const handleClose = useCallback(() => {
    actions.closeSheet();
    void actions.dismiss();
  }, [actions]);

  const handlePreview = useCallback(async () => {
    const ok = await actions.preview();
    if (!ok) return;
    actions.continueInFullScreen();
    router.push(ANNOUNCEMENT_CONFIRM_HREF);
  }, [actions]);

  const handleFullScreen = useCallback(() => {
    actions.continueInFullScreen();
    router.push(ANNOUNCEMENT_CREATE_HREF);
  }, [actions]);

  const busy = composer.isPreviewing || composer.isSending;
  const footerActions: FloatingActionItem[] = [
    {
      key: "fullscreen",
      label: "Mở toàn màn hình",
      variant: "outline",
      disabled: busy,
      onPress: handleFullScreen,
      testID: "announcement-sheet-fullscreen",
    },
    {
      key: "preview",
      label: "Xem trước",
      variant: "primary",
      loading: composer.isPreviewing,
      disabled:
        busy ||
        !composer.isOnline ||
        composer.cooldownSeconds > 0 ||
        !composer.canSend,
      onPress: () => void handlePreview(),
      testID: "announcement-sheet-preview",
    },
  ];

  return (
    <BottomSheetWindow
      visible={composer.isSheetVisible}
      title="Gửi thông báo"
      accessibilityLabel="Gửi thông báo"
      onClose={handleClose}
      footer={<FloatingActionBar placement="sheet" actions={footerActions} />}
    >
      <AnnouncementComposerForm composer={composer} variant="sheet" />
    </BottomSheetWindow>
  );
}
