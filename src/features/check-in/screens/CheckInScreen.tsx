import { Permission, useCanAny } from "@/features/authorization";
import { useIsReadOnly } from "@/infrastructure/query/connectivity";
import { ForbiddenScreen } from "@/routes/navigation/ForbiddenScreen";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, hexToRgba, radii } from "@/theme";
import {
  router,
  useFocusEffect,
  useLocalSearchParams,
  type Href,
} from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ComponentType,
} from "react";
import {
  ActivityIndicator,
  Alert,
  AppState,
  Image,
  Pressable,
  StyleSheet,
  View,
} from "react-native";

import type {
  CheckInCameraMode,
  VisionCameraModule,
  VisionCheckInCameraProps,
  VisionFallbackReason,
} from "../camera/cameraAdapters.types";
import { loadVisionCamera } from "../camera/visionCameraLoader";
import { CheckInHeader } from "../components/CheckInHeader";
import { AttendanceContextSheet } from "../components/AttendanceContextSheet";
import { EarlyLeaveReasonSheet } from "../components/EarlyLeaveReasonSheet";
import { CheckInProcessingBanner } from "../components/CheckInProcessingBanner";
import { CheckInResultSheet } from "../components/CheckInResultSheet";
import { CheckInSessionHistorySheet } from "../components/CheckInSessionHistorySheet";
import { CheckInSideControls } from "../components/CheckInSideControls";
import { CheckInViewfinder } from "../components/CheckInViewfinder";
import { ManualCameraBanner } from "../components/ManualCameraBanner";
import { ManualExpoCheckInCamera } from "../components/ManualExpoCheckInCamera";
import { VisionCameraErrorBoundary } from "../components/VisionCameraErrorBoundary";
import { useCheckInCamera } from "../hooks/useCheckInCamera";
import { useCheckInCameraLayout } from "../hooks/useCheckInCameraLayout";
import { useFaceCheckInSession } from "../hooks/useFaceCheckInSession";
import { attendanceContextActions } from "../services/attendanceContextActions";
import { useCheckInCameraStore } from "../store/checkInCamera.store";
import type {
  FaceQualityReason,
  ScannerState,
  BackendFaceCheckInContext,
} from "../types/faceScanner.types";

const APP_LOGO = require("../../../../assets/logo/android/launchericon-512x512.png");

const CAMERA_PERMISSION_DESCRIPTION =
  "Camera được dùng để nhận diện khuôn mặt và điểm danh học viên/HLV.";
const CAMERA_PERMISSION_DENIED_DESCRIPTION =
  "Bạn đã từ chối quyền Camera. Vui lòng cho phép để tiếp tục điểm danh.";
const CAMERA_PERMISSION_LOCKED_DESCRIPTION =
  "Thiết bị không cho hỏi lại quyền Camera. Vui lòng bật quyền trong phần Cài đặt của hệ thống.";

type ScannerPresentation = {
  state: ScannerState;
  message: string;
  qualityReason: FaceQualityReason;
};

const DEFAULT_SCANNER_PRESENTATION: ScannerPresentation = {
  state: "initializing",
  message: "Đang khởi động camera...",
  qualityReason: "NO_FACE",
};

export default function CheckInScreen() {
  const canCheckIn = useCanAny([
    Permission.SESSION_ATTENDANCE_CREATE,
    Permission.COACH_TIMESHEET_CREATE,
  ]);
  const isReadOnly = useIsReadOnly();
  const { returnToClassSessionId: rawReturnToClassSessionId } =
    useLocalSearchParams<{ returnToClassSessionId?: string | string[] }>();
  const returnToAttendanceHref = useMemo(() => {
    const classSessionId = Array.isArray(rawReturnToClassSessionId)
      ? rawReturnToClassSessionId[0]
      : rawReturnToClassSessionId;
    if (!classSessionId || !/^[a-zA-Z0-9-]+$/.test(classSessionId)) {
      return null;
    }

    return `/class-sessions/${classSessionId}/attendance` as Href;
  }, [rawReturnToClassSessionId]);
  const layout = useCheckInCameraLayout();
  const session = useFaceCheckInSession();
  const isCameraEnabled = useCheckInCameraStore((state) => state.isCameraEnabled);
  const setCameraEnabled = useCheckInCameraStore(
    (state) => state.setCameraEnabled,
  );
  const [initialVisionLoad] = useState(loadVisionCamera);
  const [isFocused, setIsFocused] = useState(false);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [manualCameraError, setManualCameraError] = useState<string | null>(
    null,
  );
  const [cameraMode, setCameraMode] = useState<CheckInCameraMode>(
    initialVisionLoad.available ? "vision-auto" : "manual",
  );
  const [fallbackReason, setFallbackReason] =
    useState<VisionFallbackReason | null>(
      initialVisionLoad.available ? null : initialVisionLoad.reason,
    );
  const [VisionCameraAdapter, setVisionCameraAdapter] =
    useState<ComponentType<VisionCheckInCameraProps> | null>(() =>
      initialVisionLoad.available
        ? initialVisionLoad.module.VisionCheckInCamera
        : null,
    );
  const [visionAttemptKey, setVisionAttemptKey] = useState(0);
  const [visionFlashAvailable, setVisionFlashAvailable] = useState(false);
  const [manualReviewVisible, setManualReviewVisible] = useState(false);
  const [scannerPresentation, setScannerPresentation] =
    useState<ScannerPresentation>(DEFAULT_SCANNER_PRESENTATION);
  const [earlyLeaveContext, setEarlyLeaveContext] =
    useState<BackendFaceCheckInContext | null>(null);
  const [contextActionPending, setContextActionPending] = useState<{
    contextId: string;
    action: "check-in" | "check-out" | "early-leave";
  } | null>(null);

  const {
    handlePermissionAction,
    refreshPermission,
    isPermissionLoading,
    isPermissionGranted,
    isPermissionDenied,
    isPermissionUndetermined,
    canAskAgain,
    isPermissionActionPending,
    permissionError,
    facing,
    torch,
    isTorchAvailable,
    toggleFacing,
    toggleTorch,
  } = useCheckInCamera();

  const activateVisionModule = useCallback((module: VisionCameraModule) => {
    setVisionCameraAdapter(() => module.VisionCheckInCamera);
    setFallbackReason(null);
    setManualReviewVisible(false);
    setManualCameraError(null);
    setIsCameraReady(false);
    setCameraMode("vision-auto");
  }, []);

  const activateManualMode = useCallback(
    (reason: VisionFallbackReason, error?: unknown) => {
      if (error)
        console.warn("[CheckInCamera] Chuyển sang camera thủ công:", error);
      setFallbackReason(reason);
      setCameraMode("manual");
      setVisionFlashAvailable(false);
      setManualReviewVisible(false);
      setIsCameraReady(false);
    },
    [],
  );

  const tryLoadVisionCamera = useCallback(() => {
    setCameraMode("vision-loading");
    setIsCameraReady(false);
    setScannerPresentation(DEFAULT_SCANNER_PRESENTATION);
    const result = loadVisionCamera();
    if (result.available) {
      activateVisionModule(result.module);
    } else {
      activateManualMode(result.reason, result.error);
    }
  }, [activateManualMode, activateVisionModule]);

  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      void refreshPermission().then((result) => {
        if (!result?.granted) setIsCameraReady(false);
      });

      return () => {
        setIsFocused(false);
        setIsCameraReady(false);
        setCameraEnabled(false);
      };
    }, [refreshPermission, setCameraEnabled]),
  );

  useEffect(() => {
    if (!isFocused) return;
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        void refreshPermission().then((result) => {
          if (!result?.granted) setIsCameraReady(false);
        });
      }
    });
    return () => subscription.remove();
  }, [isFocused, refreshPermission]);

  const leaveCheckInScreen = useCallback(() => {
    if (returnToAttendanceHref) {
      router.replace(returnToAttendanceHref);
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }, [returnToAttendanceHref]);
  const goHome = useCallback(() => router.replace("/"), []);

  const handleCameraReady = useCallback(() => {
    setManualCameraError(null);
    setIsCameraReady(true);
  }, []);

  const handleAllowPermission = useCallback(async () => {
    setManualCameraError(null);
    setIsCameraReady(false);
    await handlePermissionAction();
  }, [handlePermissionAction]);

  const handleToggleFacing = useCallback(() => {
    setManualCameraError(null);
    setIsCameraReady(false);
    setManualReviewVisible(false);
    toggleFacing();
  }, [toggleFacing]);

  const handleRetryVision = useCallback(() => {
    setVisionAttemptKey((value) => value + 1);
    tryLoadVisionCamera();
  }, [tryLoadVisionCamera]);

  const handleScannerPresentationChange = useCallback(
    (state: ScannerState, message: string, qualityReason: FaceQualityReason) =>
      setScannerPresentation({ state, message, qualityReason }),
    [],
  );

  const isCameraActive =
    isFocused && isCameraEnabled && isPermissionGranted && !manualCameraError;
  const isSubmittingOrProcessing =
    session.status === "submitting" ||
    session.status === "processing" ||
    session.isPending;
  const isCameraSuspended =
    session.isResultSheetVisible ||
    session.isContextSheetVisible ||
    earlyLeaveContext != null ||
    session.isHistorySheetVisible ||
    isSubmittingOrProcessing;
  const scannerEnabled = isCameraActive && isCameraReady && !isCameraSuspended;
  const shouldShowPermissionDialog =
    isFocused &&
    isCameraEnabled &&
    !isPermissionLoading &&
    !isPermissionGranted;
  const permissionDialogDescription =
    permissionError ||
    (!canAskAgain
      ? CAMERA_PERMISSION_LOCKED_DESCRIPTION
      : isPermissionDenied && !isPermissionUndetermined
        ? CAMERA_PERMISSION_DENIED_DESCRIPTION
        : CAMERA_PERMISSION_DESCRIPTION);
  const effectiveTorchAvailable =
    facing === "back" &&
    (cameraMode === "manual"
      ? isTorchAvailable
      : cameraMode === "vision-auto" && visionFlashAvailable);
  const canRetryVision =
    fallbackReason === "vision-runtime-error" ||
    fallbackReason === "mlkit-error";

  const contextKey = useCallback(
    (context: BackendFaceCheckInContext) =>
      context.classSessionId ?? `${context.participationId}-${context.sessionDate}`,
    [],
  );
  const notifyContextError = useCallback((error: unknown) => {
    Alert.alert(
      "Không thể hoàn tất thao tác",
      error instanceof Error ? error.message : "Vui lòng thử lại.",
    );
  }, []);
  const handleContextAction = useCallback(
    async (
      context: BackendFaceCheckInContext,
      action: "check-in" | "check-out" | "early-leave",
    ) => {
      const response = session.currentContextResponse;
      if (!response) return;
      if (action === "early-leave") {
        setEarlyLeaveContext(context);
        return;
      }
      setContextActionPending({ contextId: contextKey(context), action });
      try {
        if (action === "check-in") await attendanceContextActions.checkIn(response, context);
        else await attendanceContextActions.checkOut(context);
        session.handleNextScan();
      } catch (error) {
        notifyContextError(error);
      } finally {
        setContextActionPending(null);
      }
    },
    [contextKey, notifyContextError, session],
  );
  const confirmEarlyLeave = useCallback(async (reason: string) => {
    const response = session.currentContextResponse;
    if (!response || !earlyLeaveContext) return;
    setContextActionPending({ contextId: contextKey(earlyLeaveContext), action: "early-leave" });
    try {
      await attendanceContextActions.earlyLeave(response, earlyLeaveContext, reason);
      setEarlyLeaveContext(null);
      session.handleNextScan();
    } catch (error) {
      notifyContextError(error);
    } finally {
      setContextActionPending(null);
    }
  }, [contextKey, earlyLeaveContext, notifyContextError, session]);

  const manualScannerState: ScannerState =
    session.status === "submitting"
      ? "submitting"
      : session.status === "processing"
        ? "processing"
        : session.status === "result"
          ? "result"
          : session.status === "error"
            ? "error"
            : "scanning";

  if (!isCameraEnabled) {
    if (!canCheckIn) {
    return <ForbiddenScreen />;
  }

  return (
      <StackScreenLayout
        title="Điểm danh khuôn mặt"
        scrollEnabled={false}
        refreshEnabled={false}
        contentContainerStyle={styles.standbyLayoutContent}
      >
        <StatusBar style="dark" />
        <View style={styles.welcomeCard}>
          <Image
            source={APP_LOGO}
            style={styles.welcomeLogo}
            resizeMode="contain"
          />
          <ThemedText type="heading" style={styles.welcomeTitle}>
            Điểm danh khuôn mặt
          </ThemedText>
          <ThemedText type="bodySmall" style={styles.welcomeDescription}>
            Hệ thống nhận diện khuôn mặt tự động giúp học viên và huấn luyện
            viên điểm danh nhanh chóng. Bấm nút bên dưới hoặc đứng trước cảm
            biến để bật camera.
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Bật camera điểm danh"
            onPress={() => setCameraEnabled(true)}
            style={({ pressed }) => [
              styles.enableCameraButton,
              pressed ? styles.enableCameraButtonPressed : null,
            ]}
          >
            <ThemedText type="action" style={styles.enableCameraButtonText}>
              Bật camera
            </ThemedText>
          </Pressable>
        </View>
      </StackScreenLayout>
    );
  }

  if (!canCheckIn) {
    return <ForbiddenScreen />;
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {cameraMode === "vision-auto" && VisionCameraAdapter ? (
        <VisionCameraErrorBoundary
          resetKey={visionAttemptKey}
          onError={(error) => activateManualMode("vision-runtime-error", error)}
        >
          <VisionCameraAdapter
            key={`vision-${facing}-${visionAttemptKey}`}
            facing={facing}
            torch={torch}
            isActive={isCameraActive && !isCameraSuspended}
            scannerEnabled={scannerEnabled}
            sessionStatus={session.status}
            resetToken={session.resetToken}
            onReady={handleCameraReady}
            onFlashAvailabilityChange={setVisionFlashAvailable}
            onScannerPresentationChange={handleScannerPresentationChange}
            onPhotoCaptured={session.submitPhoto}
            onUnavailable={activateManualMode}
          />
        </VisionCameraErrorBoundary>
      ) : cameraMode === "manual" ? (
        <ManualExpoCheckInCamera
          key={`manual-${facing}-${session.resetToken}`}
          facing={facing}
          torch={torch}
          isActive={isCameraActive && !isCameraSuspended}
          busy={isSubmittingOrProcessing}
          bottomClearance={layout.bottomClearance}
          onReady={handleCameraReady}
          onReviewStateChange={setManualReviewVisible}
          onSubmitPhoto={session.submitPhoto}
          onError={setManualCameraError}
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.fallbackBackground]} />
      )}

      {isCameraEnabled ? (
        <View
          style={[StyleSheet.absoluteFill, styles.darkOverlay]}
          pointerEvents="none"
        />
      ) : null}

      <View style={styles.overlayContainer} pointerEvents="box-none">
        {isCameraEnabled ? (
          <CheckInHeader
            torch={torch}
            onToggleTorch={toggleTorch}
            isTorchAvailable={effectiveTorchAvailable}
            topInset={layout.topInset}
            onBack={leaveCheckInScreen}
          />
        ) : null}

        <CheckInProcessingBanner
          visible={isSubmittingOrProcessing}
          message={session.progressMessage}
          onCancel={session.cancelCheckIn}
        />

        {cameraMode === "manual" && fallbackReason ? (
          <ManualCameraBanner
            reason={fallbackReason}
            top={layout.headerHeight + 8}
            onRetryVision={canRetryVision ? handleRetryVision : undefined}
          />
        ) : null}

        <View
          style={[
            styles.scanArea,
            { top: layout.headerHeight, bottom: layout.bottomClearance },
          ]}
          pointerEvents="box-none"
        >
          {!isCameraEnabled ? (
            <View style={styles.welcomeCard}>
              <Image
                source={APP_LOGO}
                style={styles.welcomeLogo}
                resizeMode="contain"
              />
              <ThemedText type="heading" style={styles.welcomeTitle}>
                Điểm danh khuôn mặt
              </ThemedText>
              <ThemedText type="bodySmall" style={styles.welcomeDescription}>
                Hệ thống nhận diện khuôn mặt tự động giúp học viên và huấn luyện
                viên điểm danh nhanh chóng. Bấm nút bên dưới hoặc đứng trước cảm
                biến để bật camera.
              </ThemedText>
              <ThemedText type="bodySmall" style={styles.welcomeDescription}>
                Chỉ áp dụng khi đã có sự đồng ý của chủ sở hữu hoặc phụ huynh/người giám hộ. Nếu không dùng khuôn mặt, vui lòng liên hệ HLV để điểm danh thủ công.
              </ThemedText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Bật camera điểm danh"
                onPress={() => setCameraEnabled(true)}
                style={({ pressed }) => [
                  styles.enableCameraButton,
                  pressed ? styles.enableCameraButtonPressed : null,
                ]}
              >
                <ThemedText type="action" style={styles.enableCameraButtonText}>
                  Bật camera
                </ThemedText>
              </Pressable>
            </View>
          ) : null}

          {isCameraActive && isCameraReady ? (
            <View
              accessibilityRole="text"
              accessibilityLabel="Camera đang hoạt động để điểm danh khuôn mặt"
              style={styles.cameraActiveBadge}
            >
              <View style={styles.cameraActiveDot} />
              <ThemedText type="featureLabel" style={styles.cameraActiveText}>
                Camera đang hoạt động
              </ThemedText>
            </View>
          ) : null}

          {isCameraActive && !isCameraReady ? (
            <View
              style={[
                styles.cameraLoadingBadge,
                cameraMode === "manual" && fallbackReason != null
                  ? styles.cameraLoadingBadgeBelowBanner
                  : null,
              ]}
            >
              <ActivityIndicator color={Colors.light.surface} />
              <ThemedText type="bodySmall" style={styles.cameraLoadingText}>
                Đang mở camera...
              </ThemedText>
            </View>
          ) : null}

          {isCameraActive && isCameraReady && !manualReviewVisible ? (
            <CheckInViewfinder
              scanState={
                cameraMode === "manual"
                  ? manualScannerState
                  : scannerPresentation.state
              }
              scanAreaHeight={layout.scanAreaHeight}
              feedbackMessage={
                cameraMode === "manual"
                  ? session.errorMessage ||
                    "Căn khuôn mặt vào khung rồi nhấn nút chụp"
                  : session.errorMessage || scannerPresentation.message
              }
              qualityReason={
                cameraMode === "manual"
                  ? "NO_FACE"
                  : scannerPresentation.qualityReason
              }
            />
          ) : null}
        </View>

        {isCameraActive && !manualReviewVisible ? (
          <CheckInSideControls
            onToggleFacing={handleToggleFacing}
            onOpenHistory={session.openHistorySheet}
            historyCount={session.sessionHistory.length}
            top={layout.controlsTop}
          />
        ) : null}
      </View>

      <CheckInResultSheet
        visible={session.isResultSheetVisible}
        isPending={session.isPending}
        progressMessage={session.progressMessage}
        record={session.currentResult}
        failure={session.currentFailure}
        onNextScan={session.handleNextScan}
        onClose={session.closeResultSheet}
        onCancel={session.cancelCheckIn}
      />
      <AttendanceContextSheet
        visible={session.isContextSheetVisible}
        response={session.currentContextResponse}
        pendingAction={contextActionPending}
        onAction={handleContextAction}
        onNextScan={session.handleNextScan}
        onClose={session.closeContextSheet}
      />
      <EarlyLeaveReasonSheet
        visible={earlyLeaveContext != null}
        context={earlyLeaveContext}
        pending={contextActionPending?.action === "early-leave"}
        onCancel={() => setEarlyLeaveContext(null)}
        onConfirm={(reason) => void confirmEarlyLeave(reason)}
      />
      <CheckInSessionHistorySheet
        visible={session.isHistorySheetVisible}
        history={session.sessionHistory}
        onClose={session.closeHistorySheet}
      />

      <ConfirmationDialog
        visible={shouldShowPermissionDialog}
        title="Sử dụng Camera để điểm danh"
        description={permissionDialogDescription}
        // HIG: before the first system alert, offer one neutral action only.
        hideCancel={isPermissionUndetermined && !permissionError}
        cancelLabel="Quay lại"
        confirmLabel={canAskAgain ? "Tiếp tục" : "Mở Cài đặt"}
        pending={isPermissionActionPending}
        actionOrder="confirm-cancel"
        onCancel={goHome}
        onConfirm={() => void handleAllowPermission()}
      />
      <ConfirmationDialog
        visible={Boolean(manualCameraError)}
        title="Không mở được Camera"
        description={manualCameraError || "Camera chưa khởi động được."}
        cancelLabel="Quay lại"
        confirmLabel="Thử lại"
        onCancel={leaveCheckInScreen}
        onConfirm={() => {
          setManualCameraError(null);
          setIsCameraReady(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
  },
  standbyLayoutContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  fallbackBackground: {
    backgroundColor: "#18191B",
  },
  darkOverlay: {
    backgroundColor: "rgba(0, 0, 0, 0.15)",
  },
  overlayContainer: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  scanArea: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  cameraLoadingBadge: {
    position: "absolute",
    top: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
    borderRadius: radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    zIndex: 2,
  },
  cameraLoadingText: {
    color: Colors.light.surface,
  },
  cameraLoadingBadgeBelowBanner: {
    top: 76,
  },
  welcomeCard: {
    width: "82%",
    maxWidth: 360,
    alignItems: "center",
    gap: 16,
    borderRadius: radii.lg,
    backgroundColor: Colors.light.surface,
    paddingHorizontal: 24,
    paddingVertical: 28,
  },
  welcomeLogo: {
    width: 88,
    height: 88,
    borderRadius: 20,
  },
  welcomeTitle: {
    color: Colors.light.primary,
    textAlign: "center",
  },
  welcomeDescription: {
    color: Colors.light.textSecondary,
    textAlign: "center",
  },
  enableCameraButton: {
    minHeight: 48,
    minWidth: 180,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.md,
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 20,
  },
  enableCameraButtonPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.97 }],
  },
  enableCameraButtonText: {
    color: Colors.light.surface,
  },
  cameraActiveBadge: {
    position: "absolute",
    top: 12,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: hexToRgba(Colors.light.text, 0.62),
  },
  cameraActiveDot: {
    width: 8,
    height: 8,
    borderRadius: radii.pill,
    backgroundColor: Colors.light.error,
  },
  cameraActiveText: {
    color: Colors.light.surface,
  },
});
