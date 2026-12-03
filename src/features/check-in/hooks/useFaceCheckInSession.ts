import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';

import {
  failureFromFaceCheckInResponse,
  faceCheckInApi,
  mapBackendResponseToRecord,
  toCheckInFailure,
} from '../services/faceCheckInApi';
import type {
  CheckInFailure,
  CheckInRecord,
} from '../types/faceScanner.types';
import type { FaceCheckInSessionStatus } from '../types/camera.types';

const INITIAL_PROGRESS = 'Đang gửi ảnh để nhận diện...';

export function useFaceCheckInSession() {
  const [status, setStatus] = useState<FaceCheckInSessionStatus>('idle');
  const [currentResult, setCurrentResult] = useState<CheckInRecord | null>(null);
  const [currentFailure, setCurrentFailure] = useState<CheckInFailure | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [progressMessage, setProgressMessage] = useState(INITIAL_PROGRESS);
  const [sessionHistory, setSessionHistory] = useState<CheckInRecord[]>([]);
  const [isResultSheetVisible, setIsResultSheetVisible] = useState(false);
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
        if (result.status === 'SUCCESS') {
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
      }
    },
    [applyFailure, clearActiveScan],
  );

  const resetSessionView = useCallback(() => {
    clearActiveScan(true);
    setIsPending(false);
    setIsResultSheetVisible(false);
    setCurrentResult(null);
    setCurrentFailure(null);
    setErrorMessage(null);
    setProgressMessage(INITIAL_PROGRESS);
    setStatus('idle');
    setResetToken((value) => value + 1);
  }, [clearActiveScan]);

  const openHistorySheet = useCallback(() => setIsHistorySheetVisible(true), []);
  const closeHistorySheet = useCallback(() => setIsHistorySheetVisible(false), []);

  return {
    status,
    currentResult,
    currentFailure,
    isPending,
    progressMessage,
    sessionHistory,
    isResultSheetVisible,
    isHistorySheetVisible,
    errorMessage,
    resetToken,
    submitPhoto,
    handleNextScan: resetSessionView,
    closeResultSheet: resetSessionView,
    cancelCheckIn: resetSessionView,
    openHistorySheet,
    closeHistorySheet,
  };
}
