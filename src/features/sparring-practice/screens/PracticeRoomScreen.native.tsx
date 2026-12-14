import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StatusBar, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { VideoView, useVideoPlayer } from 'expo-video';
import * as Haptics from 'expo-haptics';
import * as ScreenOrientation from 'expo-screen-orientation';
import { ChevronLeft, HelpCircle, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/shared/ui/ThemedText';
import { resolvePracticeVideoUrl } from '../data/practiceApi';
import { useCachedPracticeVideo } from '../hooks/useCachedPracticeVideo';
import { usePracticeCountdown } from '../hooks/usePracticeCountdown';
import { usePracticeRoom } from '../hooks/usePracticeRoom';
import type { PracticeSide, PracticeStatus } from '../domain/practice.types';
import { createPracticeVideoSync } from '../domain/practiceVideoSync';

type ScorePoint = 1 | 2 | 3;

function formatPracticeStatusLabel(
  status: PracticeStatus,
  countdownSeconds: number | null,
  connecting = false,
  isReady = false,
  canStart = false,
): string {
  if (connecting) return 'ĐANG KẾT NỐI';
  switch (status) {
    case 'WAITING':
      if (canStart) return 'CHỜ BẮT ĐẦU';
      if (isReady) return 'ĐÃ SẴN SÀNG';
      return 'CHỜ SẴN SÀNG';
    case 'COUNTDOWN':
      return countdownSeconds ? `ĐẾM NGƯỢC ${countdownSeconds}` : 'CHUẨN BỊ';
    case 'RUNNING':
      return 'ĐANG CHẤM ĐIỂM';
    case 'PAUSED':
      return 'TẠM DỪNG';
    case 'FINISHED':
      return 'KẾT THÚC';
    case 'CLOSED':
      return 'ĐÃ ĐÓNG';
  }
}

function getPracticeWinnerLabel(redScore: number, blueScore: number): string {
  if (redScore > blueScore) return 'ĐỎ THẮNG';
  if (blueScore > redScore) return 'XANH THẮNG';
  return 'HÒA';
}

function SideScoreButton({
  side,
  point,
  enabled,
  onScore,
}: {
  side: PracticeSide;
  point: ScorePoint;
  enabled: boolean;
  onScore: (side: PracticeSide, point: ScorePoint) => void;
}) {
  const isRed = side === 'red';
  const [flashing, setFlashing] = useState(false);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    };
  }, []);

  const handlePress = () => {
    if (!enabled) return;
    setFlashing(true);
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    flashTimerRef.current = setTimeout(() => setFlashing(false), 160);
    onScore(side, point);
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${isRed ? 'Đỏ' : 'Xanh'} cộng ${point} điểm`}
      accessibilityState={{ disabled: !enabled }}
      disabled={!enabled}
      onPress={handlePress}
      style={({ pressed }) => {
        const isActive = enabled && (pressed || flashing);
        return [
          styles.sideButton,
          isRed ? styles.redSideButton : styles.blueSideButton,
          !enabled && styles.sideButtonDisabled,
          isActive && (isRed ? styles.redSideButtonActive : styles.blueSideButtonActive),
          pressed && enabled && styles.sideButtonPressed,
        ];
      }}
    >
      <ThemedText style={styles.sideButtonText}>+{point}</ThemedText>
    </Pressable>
  );
}

export function PracticeRoomScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { roomCode: raw } = useLocalSearchParams<{ roomCode: string }>();
  const roomCode = Array.isArray(raw) ? raw[0] : raw ?? '';
  const { snapshot, receivedAt, error, connecting, send } = usePracticeRoom(roomCode);
  const resolvedVideoUrl = useMemo(
    () => resolvePracticeVideoUrl(snapshot.videoUrl),
    [snapshot.videoUrl],
  );
  const {
    localUri: cachedVideoUri,
    downloading: downloadingVideo,
    progress: downloadProgress,
    error: downloadError,
  } = useCachedPracticeVideo(resolvedVideoUrl);
  const player = useVideoPlayer(cachedVideoUri, (videoPlayer) => { videoPlayer.loop = false; });
  const enabled = snapshot.status === 'RUNNING';
  const isCountdown = snapshot.status === 'COUNTDOWN';
  const isFinished = snapshot.status === 'FINISHED' || snapshot.status === 'CLOSED';
  const isWaitingOrPaused = snapshot.status === 'WAITING' || snapshot.status === 'PAUSED';
  const countdownSeconds = usePracticeCountdown(snapshot.status, snapshot.countdownEndsAtEpochMs);
  const [isReady, setIsReady] = useState(false);
  const [readyPopupDismissed, setReadyPopupDismissed] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);
  const syncVideo = useMemo(() => createPracticeVideoSync(player), [player]);
  const latestRef = useRef({ status: snapshot.status, mediaOffsetMs: snapshot.mediaOffsetMs, receivedAt, timelineVersion: snapshot.timelineVersion, source: cachedVideoUri });

  useEffect(() => {
    setReadyPopupDismissed(false);
  }, [snapshot.status, cachedVideoUri]);

  useEffect(() => {
    if (
      !snapshot.videoUploaded ||
      ((snapshot.status === 'WAITING' || snapshot.status === 'PAUSED') &&
        snapshot.judges.length > 0 &&
        snapshot.judges.every((judge) => !judge.ready))
    ) {
      setIsReady(false);
    }
  }, [snapshot.judges, snapshot.status, snapshot.videoUploaded]);

  useEffect(() => {
    setVideoError(null);
  }, [cachedVideoUri]);

  useEffect(() => {
    latestRef.current = { status: snapshot.status, mediaOffsetMs: snapshot.mediaOffsetMs, receivedAt, timelineVersion: snapshot.timelineVersion, source: cachedVideoUri };
    syncVideo(latestRef.current);
  }, [snapshot.status, snapshot.mediaOffsetMs, cachedVideoUri, snapshot.timelineVersion, receivedAt, syncVideo]);

  useEffect(() => {
    void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
    return () => { void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP); };
  }, []);

  useEffect(() => {
    const sync = () => syncVideo(latestRef.current);
    const subscription = player.addListener('statusChange', (payload) => {
      if (payload.status === 'error') {
        setVideoError(payload.error?.message || 'Không thể phát video trên thiết bị này.');
      } else if (payload.status === 'readyToPlay') {
        setVideoError(null);
      }
      sync();
    });
    const id = setInterval(sync, 500);
    return () => {
      clearInterval(id);
      subscription.remove();
      player.playbackRate = 1;
    };
  }, [player, syncVideo]);

  const score = (side: PracticeSide, point: ScorePoint) => {
    if (!enabled) return;
    void Haptics.impactAsync(point === 1 ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Heavy);
    send({ type: 'judgeScore', side, points: point });
  };

  const toggleReady = () => {
    if (!snapshot.videoUploaded || !cachedVideoUri || connecting) return;
    const nextReady = !isReady;
    setIsReady(nextReady);
    send({ type: nextReady ? 'ready' : 'notReady' });
  };

  const statusLabel = formatPracticeStatusLabel(
    snapshot.status,
    countdownSeconds,
    connecting,
    isReady,
    snapshot.canStart,
  );
  const winnerLabel = getPracticeWinnerLabel(snapshot.redScore, snapshot.blueScore);
  const allJudgesReady =
    snapshot.canStart ||
    (snapshot.judges.length > 0 && snapshot.judges.every((judge) => judge.ready));
  const showReadyPopup = isWaitingOrPaused && !readyPopupDismissed && !allJudgesReady;

  return (
    <View style={styles.container}>
      <StatusBar hidden />

      <View
        style={[
          styles.topBar,
          {
            paddingLeft: Math.max(10, insets.left),
            paddingRight: Math.max(10, insets.right),
          },
        ]}
      >
        <View style={styles.topBarLeft}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Rời phòng tập"
            onPress={() => router.back()}
            style={({ pressed }) => [styles.topIconButton, pressed && styles.iconPressed]}
          >
            <ChevronLeft size={22} color="#FFFFFF" />
          </Pressable>
          <View style={styles.roomChip}>
            <ThemedText selectable style={styles.roomChipText}>
              Phòng {roomCode}
            </ThemedText>
          </View>
        </View>

        {!isFinished ? (
          <View style={styles.topBarCenter}>
            <ThemedText style={[styles.topScore, styles.topScoreRed]}>
              ĐỎ {snapshot.redScore}
            </ThemedText>
            <ThemedText style={styles.topScoreDash}>—</ThemedText>
            <ThemedText style={[styles.topScore, styles.topScoreBlue]}>
              {snapshot.blueScore} XANH
            </ThemedText>
          </View>
        ) : (
          <View style={styles.topBarCenter} />
        )}

        <View style={styles.topBarRight}>
          {isFinished ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Rời phòng tập"
              onPress={() => router.back()}
              style={({ pressed }) => [
                styles.topLeaveButton,
                pressed && styles.iconPressed,
              ]}
            >
              <ThemedText style={styles.topLeaveButtonText}>Rời phòng</ThemedText>
            </Pressable>
          ) : (
            <View style={styles.statusBadge}>
              <View
                style={[
                  styles.statusDot,
                  snapshot.status === 'RUNNING' && styles.statusDotRunning,
                  snapshot.status === 'WAITING' && snapshot.canStart && styles.statusDotCountdown,
                  snapshot.status === 'WAITING' && !snapshot.canStart && isReady && styles.statusDotRunning,
                  isCountdown && styles.statusDotCountdown,
                ]}
              />
              <ThemedText numberOfLines={1} style={styles.statusText}>
                {statusLabel}
              </ThemedText>
            </View>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Hướng dẫn chấm điểm"
            onPress={() => setShowHelp((prev) => !prev)}
            style={({ pressed }) => [styles.topIconButton, pressed && styles.iconPressed]}
          >
            <HelpCircle size={18} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      <View style={styles.mainStage}>
        {/* Left black rail: Red scoring buttons (+1, +2, +3) */}
        <View
          style={[
            styles.sideRail,
            {
              paddingLeft: Math.max(6, insets.left),
              paddingBottom: Math.max(6, insets.bottom),
            },
          ]}
        >
          <View style={[styles.sideHeader, styles.redSideHeader]}>
            <ThemedText style={styles.sideHeaderText}>ĐỎ</ThemedText>
          </View>
          <View style={styles.sideButtonsColumn}>
            <SideScoreButton side="red" point={1} enabled={enabled} onScore={score} />
            <SideScoreButton side="red" point={2} enabled={enabled} onScore={score} />
            <SideScoreButton side="red" point={3} enabled={enabled} onScore={score} />
          </View>
        </View>

        {/* Center stage: Expanded video + compact overlays */}
        <View style={styles.videoViewport}>
          {cachedVideoUri ? (
            <VideoView
              key={cachedVideoUri}
              player={player}
              style={styles.videoPlayer}
              nativeControls={false}
              contentFit="contain"
            />
          ) : (
            <View style={styles.emptyVideo}>
              <ThemedText style={styles.emptyVideoText}>
                {downloadingVideo
                  ? `Đang tải video về máy… ${downloadProgress ?? 0}%`
                  : 'Đang chờ video từ web…'}
              </ThemedText>
            </View>
          )}
          {downloadError || videoError ? (
            <View style={styles.videoErrorBanner}>
              <ThemedText selectable style={styles.videoErrorText}>
                Lỗi phát video: {downloadError ?? videoError}
              </ThemedText>
            </View>
          ) : null}

          {showReadyPopup ? (
            <View style={styles.overlayBackdrop} pointerEvents="box-none">
              <View style={styles.overlayCard}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Đóng hộp thoại sẵn sàng"
                  onPress={() => setReadyPopupDismissed(true)}
                  style={({ pressed }) => [
                    styles.popupCloseButton,
                    pressed && styles.iconPressed,
                  ]}
                >
                  <X size={16} color="#D4D4D8" />
                </Pressable>
                <ThemedText style={styles.waitingText}>
                  {snapshot.status === 'PAUSED'
                    ? 'Đã tạm dừng — chờ đủ trọng tài sẵn sàng'
                    : downloadingVideo
                      ? `Đang tải video về máy… ${downloadProgress ?? 0}%`
                      : cachedVideoUri
                        ? 'Video đã sẵn sàng — nhấn Sẵn sàng để bắt đầu'
                        : 'Chờ tải video từ màn hình điều hành'}
                </ThemedText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={isReady ? 'Hủy sẵn sàng' : 'Sẵn sàng'}
                  accessibilityState={{
                    disabled: !cachedVideoUri || connecting,
                    selected: isReady,
                  }}
                  disabled={!cachedVideoUri || connecting}
                  onPress={toggleReady}
                  style={({ pressed }) => [
                    styles.readyButton,
                    isReady && styles.readyButtonActive,
                    (!cachedVideoUri || connecting) && styles.readyButtonDisabled,
                    pressed && cachedVideoUri && !connecting && styles.sideButtonPressed,
                  ]}
                >
                  <ThemedText style={styles.readyButtonText}>
                    {downloadingVideo
                      ? `ĐANG TẢI ${downloadProgress ?? 0}%`
                      : isReady
                        ? 'ĐÃ SẴN SÀNG — HỦY'
                        : 'SẴN SÀNG'}
                  </ThemedText>
                </Pressable>
              </View>
            </View>
          ) : null}

          {isWaitingOrPaused && !showReadyPopup && !allJudgesReady ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Mở lại hộp thoại sẵn sàng"
              onPress={() => setReadyPopupDismissed(false)}
              style={({ pressed }) => [
                styles.reopenReadyPill,
                isReady && styles.reopenReadyPillActive,
                pressed && styles.iconPressed,
              ]}
            >
              <ThemedText style={styles.reopenReadyPillText}>
                {isReady ? 'Đã sẵn sàng • Mở lại' : 'Mở Sẵn sàng'}
              </ThemedText>
            </Pressable>
          ) : null}

          {isCountdown ? (
            <View style={styles.countdownBackdrop}>
              <ThemedText style={styles.countdownEyebrow}>
                CHUẨN BỊ CHẤM ĐIỂM
              </ThemedText>
              <View style={styles.countdownRing}>
                <ThemedText style={styles.countdownDigit}>
                  {countdownSeconds ?? 3}
                </ThemedText>
              </View>
              <ThemedText style={styles.countdownSubtext}>
                Bắt đầu ngay khi hết đếm ngược
              </ThemedText>
            </View>
          ) : null}

          {isFinished ? (
            <View style={styles.finishedBackdrop}>
              <View style={styles.finishedCard}>
                <View style={styles.finishedBadge}>
                  <ThemedText style={styles.finishedBadgeText}>
                    {snapshot.status === 'CLOSED' ? 'PHÒNG ĐÃ ĐÓNG' : winnerLabel}
                  </ThemedText>
                </View>
                <ThemedText style={styles.finishedTitle}>KẾT THÚC</ThemedText>
                <View style={styles.finishedScoreRow}>
                  <View style={[styles.finishedScoreBox, styles.finishedRedBox]}>
                    <ThemedText style={styles.finishedSideLabel}>ĐỎ</ThemedText>
                    <ThemedText style={styles.finishedScoreValue}>
                      {snapshot.redScore}
                    </ThemedText>
                  </View>
                  <ThemedText style={styles.finishedScoreDivider}>—</ThemedText>
                  <View style={[styles.finishedScoreBox, styles.finishedBlueBox]}>
                    <ThemedText style={styles.finishedSideLabel}>XANH</ThemedText>
                    <ThemedText style={styles.finishedScoreValue}>
                      {snapshot.blueScore}
                    </ThemedText>
                  </View>
                </View>
                <ThemedText style={styles.finishedHint}>
                  Chờ điều hành đặt lại kết quả để tiếp tục
                </ThemedText>
              </View>
            </View>
          ) : null}

          {showHelp ? (
            <View style={styles.helpBackdrop} pointerEvents="box-none">
              <View style={styles.helpCard}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Đóng hướng dẫn"
                  onPress={() => setShowHelp(false)}
                  style={({ pressed }) => [
                    styles.popupCloseButton,
                    pressed && styles.iconPressed,
                  ]}
                >
                  <X size={16} color="#D4D4D8" />
                </Pressable>
                <ThemedText style={styles.helpTitle}>Cách chấm điểm</ThemedText>
                <ThemedText style={styles.helpItem}>• +1: Đòn đấm / đá giáp hợp lệ</ThemedText>
                <ThemedText style={styles.helpItem}>• +2: Đòn xoay đá giáp</ThemedText>
                <ThemedText style={styles.helpItem}>• +3: Đòn đá đầu</ThemedText>
              </View>
            </View>
          ) : null}

          {error ? (
            <View style={styles.floatingErrorBanner} pointerEvents="none">
              <ThemedText selectable style={styles.errorText}>
                {error}
              </ThemedText>
            </View>
          ) : null}
        </View>

        {/* Right black rail: Blue scoring buttons (+1, +2, +3) */}
        <View
          style={[
            styles.sideRail,
            {
              paddingRight: Math.max(6, insets.right),
              paddingBottom: Math.max(6, insets.bottom),
            },
          ]}
        >
          <View style={[styles.sideHeader, styles.blueSideHeader]}>
            <ThemedText style={styles.sideHeaderText}>XANH</ThemedText>
          </View>
          <View style={styles.sideButtonsColumn}>
            <SideScoreButton side="blue" point={1} enabled={enabled} onScore={score} />
            <SideScoreButton side="blue" point={2} enabled={enabled} onScore={score} />
            <SideScoreButton side="blue" point={3} enabled={enabled} onScore={score} />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  topBar: {
    height: 44,
    backgroundColor: '#161618',
    borderBottomWidth: 1,
    borderBottomColor: '#27272A',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  topBarLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  topBarCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  topBarRight: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
  },
  topIconButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderCurve: 'continuous',
  },
  iconPressed: { opacity: 0.6 },
  roomChip: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderCurve: 'continuous',
  },
  roomChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#F4F4F5',
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.4,
  },
  topScore: {
    fontSize: 17,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  topScoreRed: { color: '#F87171' },
  topScoreBlue: { color: '#60A5FA' },
  topScoreDash: { color: '#A1A1AA', fontSize: 15, fontWeight: '800' },
  topLeaveButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#A21D22',
  },
  topLeaveButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#9CA3AF',
  },
  statusDotRunning: { backgroundColor: '#22C55E' },
  statusDotCountdown: { backgroundColor: '#F59E0B' },
  statusDotFinished: { backgroundColor: '#EF4444' },
  statusText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800', letterSpacing: 0.4 },

  mainStage: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#000000',
  },
  sideRail: {
    width: 132,
    backgroundColor: '#0B0B0B',
    paddingHorizontal: 6,
    paddingTop: 6,
    gap: 6,
  },
  sideHeader: {
    height: 22,
    borderRadius: 6,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  redSideHeader: {
    backgroundColor: 'rgba(220, 38, 38, 0.24)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.65)',
  },
  blueSideHeader: {
    backgroundColor: 'rgba(37, 99, 235, 0.24)',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.65)',
  },
  sideHeaderText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  sideButtonsColumn: {
    flex: 1,
    gap: 8,
  },
  sideButton: {
    flex: 1,
    borderRadius: 16,
    borderCurve: 'continuous',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
  },
  redSideButton: {
    backgroundColor: '#DC2626',
    borderColor: '#F87171',
  },
  blueSideButton: {
    backgroundColor: '#2563EB',
    borderColor: '#60A5FA',
  },
  redSideButtonActive: {
    backgroundColor: '#EF4444',
    borderColor: '#FECACA',
    boxShadow: '0 0 18px rgba(248, 113, 113, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.35)',
  },
  blueSideButtonActive: {
    backgroundColor: '#3B82F6',
    borderColor: '#BFDBFE',
    boxShadow: '0 0 18px rgba(96, 165, 250, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.35)',
  },
  sideButtonPressed: {
    transform: [{ scale: 0.97 }],
  },
  sideButtonDisabled: {
    opacity: 0.35,
  },
  sideButtonText: {
    fontSize: 34,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 40,
    fontVariant: ['tabular-nums'],
  },

  videoViewport: {
    flex: 1,
    backgroundColor: '#000000',
    position: 'relative',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoPlayer: {
    width: '100%',
    height: '100%',
  },
  emptyVideo: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  emptyVideoText: { color: '#D4D4D8', fontSize: 16, fontWeight: '700' },
  videoErrorBanner: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderCurve: 'continuous',
    backgroundColor: 'rgba(185, 28, 28, 0.92)',
    zIndex: 20,
  },
  videoErrorText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', textAlign: 'center' },

  overlayBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.36)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  overlayCard: {
    position: 'relative',
    maxWidth: 296,
    width: '100%',
    backgroundColor: 'rgba(24, 24, 27, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: 14,
    borderCurve: 'continuous',
    paddingHorizontal: 16,
    paddingVertical: 14,
    paddingTop: 28,
    alignItems: 'center',
    gap: 10,
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45)',
  },
  popupCloseButton: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 32,
    height: 32,
    borderRadius: 8,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  waitingText: {
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  readyButton: {
    backgroundColor: '#16A34A',
    minHeight: 44,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  readyButtonActive: {
    backgroundColor: '#0F766E',
    borderWidth: 2,
    borderColor: '#6EE7B7',
  },
  readyButtonDisabled: { opacity: 0.4 },
  readyButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '900' },

  reopenReadyPill: {
    position: 'absolute',
    bottom: 12,
    backgroundColor: 'rgba(22, 163, 74, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    minHeight: 36,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.35)',
  },
  reopenReadyPillActive: {
    backgroundColor: 'rgba(15, 118, 110, 0.92)',
    borderColor: '#6EE7B7',
  },
  reopenReadyPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },

  helpBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    zIndex: 25,
  },
  helpCard: {
    position: 'relative',
    maxWidth: 280,
    width: '100%',
    backgroundColor: 'rgba(24, 24, 27, 0.96)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: 14,
    borderCurve: 'continuous',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 6,
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45)',
  },
  helpTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    marginBottom: 2,
  },
  helpItem: {
    color: '#E4E4E7',
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },

  countdownBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    padding: 16,
  },
  countdownEyebrow: {
    color: '#FCD34D',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 2,
  },
  countdownRing: {
    width: 132,
    height: 132,
    borderRadius: 66,
    backgroundColor: 'rgba(162, 29, 34, 0.9)',
    borderWidth: 5,
    borderColor: '#FDE68A',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 0 18px rgba(245, 158, 11, 0.6)',
  },
  countdownDigit: {
    color: '#FFFFFF',
    fontSize: 72,
    lineHeight: 82,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  countdownSubtext: {
    color: '#E4E4E7',
    fontSize: 13,
    fontWeight: '600',
  },

  finishedBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  finishedCard: {
    maxWidth: 400,
    width: '100%',
    backgroundColor: 'rgba(24, 24, 27, 0.95)',
    borderWidth: 2,
    borderColor: '#F59E0B',
    borderRadius: 18,
    borderCurve: 'continuous',
    paddingHorizontal: 24,
    paddingVertical: 18,
    alignItems: 'center',
    gap: 10,
  },
  finishedBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    borderWidth: 1,
    borderColor: '#F59E0B',
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: 999,
  },
  finishedBadgeText: {
    color: '#FDE68A',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  finishedTitle: {
    color: '#FFFFFF',
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '900',
    letterSpacing: 3,
  },
  finishedScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginVertical: 2,
  },
  finishedScoreBox: {
    minWidth: 96,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderCurve: 'continuous',
    alignItems: 'center',
  },
  finishedRedBox: {
    backgroundColor: 'rgba(220, 38, 38, 0.85)',
  },
  finishedBlueBox: {
    backgroundColor: 'rgba(37, 99, 235, 0.85)',
  },
  finishedSideLabel: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  finishedScoreValue: {
    color: '#FFFFFF',
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  finishedScoreDivider: {
    color: '#A1A1AA',
    fontSize: 24,
    fontWeight: '900',
  },
  finishedHint: {
    color: '#D4D4D8',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },

  floatingErrorBanner: {
    position: 'absolute',
    bottom: 8,
    left: 12,
    right: 12,
    alignItems: 'center',
    zIndex: 20,
  },
  errorText: {
    color: '#FFFFFF',
    backgroundColor: '#B00020',
    paddingHorizontal: 10,
    paddingVertical: 4,
    fontSize: 12,
    fontWeight: '700',
    borderRadius: 6,
    borderCurve: 'continuous',
  },
});
