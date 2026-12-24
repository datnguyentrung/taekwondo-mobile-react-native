import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';

import { cleanupTempImageFile } from '@/features/person/utils/prepareAvatarImage';

import {
  failureFromFaceCheckInResponse,
  faceCheckInApi,
  mapBackendResponseToRecord,
  toCheckInFailure,
} from '../services/faceCheckInApi';
import type {
  BackendFaceCheckInResponse,
  CheckInFailure,
  CheckInRecord,
} from '../types/faceScanner.types';
import type { FaceCheckInSessionStatus } from '../types/camera.types';

const INITIAL_PROGRESS = 'Đang gửi ảnh để nhận diện...';

function needsContextChoice(response: BackendFaceCheckInResponse) {
  const contexts = response.contexts ?? [];
  return contexts.some(
    (context) =>
      Boolean(
        context.manualCheckInAllowed ||
          context.checkInAllowed ||
          context.checkOutAllowed ||
          context.earlyLeaveAllowed,
      ),
  );
}

function fallbackFromContext(response: BackendFaceCheckInResponse): CheckInFailure {
  const states = new Set((response.contexts ?? []).map((context) => context.state));
  if (states.size === 0) {
    return { errorType: 'NO_ACTIVE_SESSION', title: 'Không có buổi tập hôm nay', message: response.message ?? 'Người này không có lịch học hoặc lịch làm việc hôm nay.', ctaLabel: 'Quét lại' };
  }
  if (states.has('BEFORE_WINDOW')) {
    return { errorType: 'EXPIRED', title: 'Chưa đến giờ điểm danh', message: response.message ?? 'Vui lòng quay lại trong thời gian điểm danh.', ctaLabel: 'Quét lại' };
  }
  return { errorType: 'UNSUPPORTED_CONTEXT', title: 'Chưa thể điểm danh', message: response.message ?? 'Buổi tập chưa sẵn sàng để điểm danh.', ctaLabel: 'Quét lại' };
}

export function useFaceCheckInSession() {
  const [status, setStatus] = useState<FaceCheckInSessionStatus>('idle');
  const [currentResult, setCurrentResult] = useState<CheckInRecord | null>(null);
  const [currentFailure, setCurrentFailure] = useState<CheckInFailure | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [progressMessage, setProgressMessage] = useState(INITIAL_PROGRESS);
  const [sessionHistory, setSessionHistory] = useState<CheckInRecord[]>([]);
  const [isResultSheetVisible, setIsResultSheetVisible] = useState(false);
  const [currentContextResponse, setCurrentContextResponse] =
    useState<BackendFaceCheckInResponse | null>(null);
  const [isContextSheetVisible, setIsContextSheetVisible] = useState(false);
  const [isHistorySheetVisible, setIsHistorySheetVisible] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resetToken, setResetToken] = useState(0);

  const isMountedRef = useRef(true);
  const activeControllerRef = useRef<AbortController | null>(null);

  const clearActiveScan = useCallback((abort: boolean) => {
    const controller = activeControllerRef.current;
    activeControllerRef.current = null;
    if (abort) controller?.abort();
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      clearActiveScan(true);
    };
  }, [clearActiveScan]);

  const applyFailure = useCallback((failure: CheckInFailure) => {
    setIsPending(false);
    setCurrentFailure(failure);
    setErrorMessage(failure.message);
    setStatus('error');
    setIsResultSheetVisible(true);
    void Haptics.notificationAsync(
      Haptics.NotificationFeedbackType.Warning,
    ).catch(() => {});
  }, []);

  const submitPhoto = useCallback(
    async (photoFilePath: string) => {
      clearActiveScan(true);
      const controller = new AbortController();
      activeControllerRef.current = controller;
      setErrorMessage(null);
      setCurrentFailure(null);
      setCurrentResult(null);
      setCurrentContextResponse(null);
      setIsContextSheetVisible(false);
      setProgressMessage(INITIAL_PROGRESS);
      setStatus('submitting');
      setIsPending(true);
      setIsResultSheetVisible(true);

      try {
        setProgressMessage('Đang nhận diện và kiểm tra điểm danh...');
        setStatus('processing');
        const result = await faceCheckInApi.submitPhoto(photoFilePath, controller.signal);
        if (!isMountedRef.current || activeControllerRef.current !== controller) {
          return;
        }

        clearActiveScan(false);
        setIsPending(false);
        if (result.decision === 'REVIEW_CONTEXT' && needsContextChoice(result)) {
          setCurrentContextResponse(result);
          setCurrentFailure(null);
          setCurrentResult(null);
          setStatus('result');
          setIsResultSheetVisible(false);
          setIsContextSheetVisible(true);
          void Haptics.selectionAsync().catch(() => {});
          return;
        }

        if (result.decision === 'REVIEW_CONTEXT') {
          // The existing result sheet already owns the no-schedule/unavailable
          // presentation, including the recognized-person card and artwork.
          // Preserve that established UI instead of replacing it with an empty
          // context sheet.
          setCurrentResult(
            result.person ? mapBackendResponseToRecord(result) : null,
          );
          applyFailure(fallbackFromContext(result));
          return;
        }

        if (result.status === 'SUCCESS' || result.decision === 'AUTO_CHECKED_IN') {
          const record = mapBackendResponseToRecord(result);
          setCurrentResult(record);
          setCurrentFailure(null);
          setSessionHistory((previous) => [record, ...previous]);
          setStatus('result');
          void Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success,
          ).catch(() => {});
          return;
        }

        const record = result.person ? mapBackendResponseToRecord(result) : null;
        const failure = failureFromFaceCheckInResponse(result);
        setCurrentResult(record);
        applyFailure(failure);
      } catch (error) {
        if (!isMountedRef.current || activeControllerRef.current !== controller) {
          return;
        }
        console.error('[FaceCheckIn] scan failed before a terminal result', {
          error: error instanceof Error ? `${error.name}: ${error.message}` : String(error),
        });
        clearActiveScan(true);
        applyFailure(toCheckInFailure(error));
      } finally {
        void cleanupTempImageFile(photoFilePath);
      }
    },
    [applyFailure, clearActiveScan],
  );

  const resetSessionView = useCallback(() => {
    clearActiveScan(true);
    setIsPending(false);
    setIsResultSheetVisible(false);
    setIsContextSheetVisible(false);
    setCurrentResult(null);
    setCurrentFailure(null);
    setCurrentContextResponse(null);
    setErrorMessage(null);
    setProgressMessage(INITIAL_PROGRESS);
    setStatus('idle');
    setResetToken((value) => value + 1);
  }, [clearActiveScan]);

  const openHistorySheet = useCallback(() => setIsHistorySheetVisible(true), []);
  const closeHistorySheet = useCallback(() => setIsHistorySheetVisible(false), []);
  const closeContextSheet = useCallback(() => setIsContextSheetVisible(false), []);

  return {
    status,
    currentResult,
    currentFailure,
    isPending,
    progressMessage,
    sessionHistory,
    isResultSheetVisible,
    currentContextResponse,
    isContextSheetVisible,
    isHistorySheetVisible,
    errorMessage,
    resetToken,
    submitPhoto,
    handleNextScan: resetSessionView,
    closeResultSheet: resetSessionView,
    cancelCheckIn: resetSessionView,
    closeContextSheet,
    openHistorySheet,
    closeHistorySheet,
  };
}
