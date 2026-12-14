import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StatusBar, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { VideoView, useVideoPlayer } from 'expo-video';
import * as Haptics from 'expo-haptics';
import * as ScreenOrientation from 'expo-screen-orientation';
import { HelpCircle, LogOut } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/shared/ui/ThemedText';
import { resolvePracticeVideoUrl } from '../data/practiceApi';
import { usePracticeCountdown } from '../hooks/usePracticeCountdown';
import { usePracticeRoom } from '../hooks/usePracticeRoom';
import type { PracticeSide, PracticeStatus } from '../domain/practice.types';
import { createPracticeVideoSync } from '../domain/practiceVideoSync';

type ScorePoint = 1 | 2 | 3;

function formatPracticeStatusLabel(
  status: PracticeStatus,
  countdownSeconds: number | null,
  connecting = false,
): string {
  if (connecting) return 'ĐANG KẾT NỐI';
  switch (status) {
    case 'WAITING':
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

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${isRed ? 'Đỏ' : 'Xanh'} cộng ${point} điểm`}
      accessibilityState={{ disabled: !enabled }}
      disabled={!enabled}
      onPress={() => onScore(side, point)}
      style={({ pressed }) => [
        styles.sideButton,
        isRed ? styles.redSideButton : styles.blueSideButton,
        !enabled && styles.sideButtonDisabled,
        pressed && enabled && styles.sideButtonPressed,
      ]}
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
  const player = useVideoPlayer(resolvedVideoUrl, (videoPlayer) => { videoPlayer.loop = false; });
  const enabled = snapshot.status === 'RUNNING';
  const isCountdown = snapshot.status === 'COUNTDOWN';
  const isFinished = snapshot.status === 'FINISHED' || snapshot.status === 'CLOSED';
  const isWaitingOrPaused = snapshot.status === 'WAITING' || snapshot.status === 'PAUSED';
  const countdownSeconds = usePracticeCountdown(snapshot.status, snapshot.countdownEndsAtEpochMs);
  const [isReady, setIsReady] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);
  const syncVideo = useMemo(() => createPracticeVideoSync(player), [player]);
  const latestRef = useRef({ status: snapshot.status, mediaOffsetMs: snapshot.mediaOffsetMs, receivedAt, timelineVersion: snapshot.timelineVersion, source: resolvedVideoUrl });

  useEffect(() => {
    setVideoError(null);
  }, [resolvedVideoUrl]);

  useEffect(() => {
    latestRef.current = { status: snapshot.status, mediaOffsetMs: snapshot.mediaOffsetMs, receivedAt, timelineVersion: snapshot.timelineVersion, source: resolvedVideoUrl };
    syncVideo(latestRef.current);
  }, [snapshot.status, snapshot.mediaOffsetMs, resolvedVideoUrl, snapshot.timelineVersion, receivedAt, syncVideo]);

  useEffect(() => {
    void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
    return () => { void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP); };
  }, []);

  useEffect(() => {
    const sync = () => syncVideo(latestRef.current);
    const subscription = player.addListener('statusChange', (payload) => {
      if (payload.status === 'error') {
        const baseMsg = payload.error?.message || 'Không thể phát video trên thiết bị này.';
        setVideoError(baseMsg);
        if (latestRef.current.source) {
          const url = latestRef.current.source;
          void fetch(url, { method: 'HEAD' })
            .then((res) => {
              setVideoError(`${baseMsg} [HTTP ${res.status} | ${res.headers.get('content-type') ?? 'no-ct'} | ${url.split('?')[0]}]`);
            })
            .catch((err: unknown) => {
              const netMsg = err instanceof Error ? err.message : String(err);
              setVideoError(`${baseMsg} [NET: ${netMsg} | ${url.split('?')[0]}]`);
            });
        }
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
    if (!snapshot.videoUploaded) return;
    const nextReady = !isReady;
    setIsReady(nextReady);
    send({ type: nextReady ? 'ready' : 'notReady' });
  };

  const statusLabel = formatPracticeStatusLabel(
    snapshot.status,
    countdownSeconds,
    connecting,
  );
  const winnerLabel = getPracticeWinnerLabel(snapshot.redScore, snapshot.blueScore);

  return (
    <View style={styles.container}>
      <StatusBar hidden />

      <View
        style={[
          styles.topBar,
          {
            paddingLeft: Math.max(16, insets.left),
            paddingRight: Math.max(16, insets.right),
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Rời phòng tập"
          onPress={() => router.back()}
          style={({ pressed }) => [styles.topIconButton, pressed && styles.iconPressed]}
        >
          <LogOut size={22} color="#FFFFFF" />
        </Pressable>
        <View style={styles.codeBadge}>
          <ThemedText style={styles.codeText}>{roomCode}</ThemedText>
        </View>
        <View style={styles.statusBadge}>
          <View
            style={[
              styles.statusDot,
              snapshot.status === 'RUNNING' && styles.statusDotRunning,
              isCountdown && styles.statusDotCountdown,
              isFinished && styles.statusDotFinished,
            ]}
          />
          <ThemedText style={styles.statusText}>{statusLabel}</ThemedText>
          <HelpCircle size={18} color="#FFFFFF" />
        </View>
      </View>

      <View style={styles.mainStage}>
        {/* Left black rail: Red scoring buttons (+1, +2, +3) */}
        <View
          style={[
            styles.sideRail,
            { paddingLeft: Math.max(8, insets.left) },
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

        {/* Center stage: Unobstructed video + clean state overlays */}
        <View style={styles.videoViewport}>
          {resolvedVideoUrl ? (
            <VideoView
              key={resolvedVideoUrl}
              player={player}
              style={styles.videoPlayer}
              nativeControls={false}
              contentFit="contain"
            />
          ) : (
            <View style={styles.emptyVideo}>
              <ThemedText style={styles.emptyVideoText}>
                Đang chờ video từ web…
              </ThemedText>
            </View>
          )}
          {videoError ? (
            <View style={styles.videoErrorBanner}>
              <ThemedText style={styles.videoErrorText}>
                Lỗi phát video: {videoError}
              </ThemedText>
            </View>
          ) : null}

          {isWaitingOrPaused ? (
            <View style={styles.overlayBackdrop}>
              <View style={styles.overlayCard}>
                <ThemedText style={styles.waitingText}>
                  {snapshot.status === 'PAUSED'
                    ? 'Đã tạm dừng — chờ đủ trọng tài sẵn sàng'
                    : snapshot.videoUploaded
                      ? 'Video đã sẵn sàng — nhấn Sẵn sàng để bắt đầu'
                      : 'Chờ tải video từ màn hình điều hành'}
                </ThemedText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={isReady ? 'Hủy sẵn sàng' : 'Sẵn sàng'}
                  accessibilityState={{
                    disabled: !snapshot.videoUploaded,
                    selected: isReady,
                  }}
                  disabled={!snapshot.videoUploaded}
                  onPress={toggleReady}
                  style={({ pressed }) => [
                    styles.readyButton,
                    isReady && styles.readyButtonActive,
                    !snapshot.videoUploaded && styles.readyButtonDisabled,
                    pressed && snapshot.videoUploaded && styles.sideButtonPressed,
                  ]}
                >
                  <ThemedText style={styles.readyButtonText}>
                    {isReady ? 'ĐÃ SẴN SÀNG — NHẤN ĐỂ HỦY' : 'SẴN SÀNG'}
                  </ThemedText>
                </Pressable>
              </View>
            </View>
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
        </View>

        {/* Right black rail: Blue scoring buttons (+1, +2, +3) */}
        <View
          style={[
            styles.sideRail,
            { paddingRight: Math.max(8, insets.right) },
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

      <View style={styles.footer} pointerEvents="none">
        <View style={styles.footerRow}>
          <ThemedText style={[styles.footerScore, styles.footerRed]}>
            ĐỎ {snapshot.redScore}
          </ThemedText>
          <ThemedText style={styles.footerDash}>—</ThemedText>
          <ThemedText style={[styles.footerScore, styles.footerBlue]}>
            {snapshot.blueScore} XANH
          </ThemedText>
          {isFinished ? (
            <View style={styles.footerFinishedPill}>
              <ThemedText style={styles.footerFinishedText}>KẾT THÚC</ThemedText>
            </View>
          ) : null}
        </View>
        {error ? <ThemedText style={styles.errorText}>{error}</ThemedText> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0B0B' },
  topBar: {
    height: 44,
    backgroundColor: '#161618',
    borderBottomWidth: 1,
    borderBottomColor: '#27272A',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topIconButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  iconPressed: { opacity: 0.6 },
  codeBadge: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingVertical: 2,
    borderRadius: 6,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeText: {
    fontSize: 20,
    fontWeight: '900',
    color: '#18181B',
    fontVariant: ['tabular-nums'],
    letterSpacing: 2,
  },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#9CA3AF',
  },
  statusDotRunning: { backgroundColor: '#22C55E' },
  statusDotCountdown: { backgroundColor: '#F59E0B' },
  statusDotFinished: { backgroundColor: '#EF4444' },
  statusText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800', letterSpacing: 0.5 },

  mainStage: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#0B0B0B',
  },
  sideRail: {
    width: 112,
    backgroundColor: '#0B0B0B',
    paddingHorizontal: 8,
    paddingVertical: 8,
    gap: 8,
  },
  sideHeader: {
    height: 26,
    borderRadius: 6,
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
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  sideButtonsColumn: {
    flex: 1,
    gap: 8,
  },
  sideButton: {
    flex: 1,
    borderRadius: 12,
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
  sideButtonPressed: {
    opacity: 0.82,
    transform: [{ scale: 0.96 }],
  },
  sideButtonDisabled: {
    opacity: 0.35,
  },
  sideButtonText: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 38,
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
    top: 12,
    left: 12,
    right: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(185, 28, 28, 0.92)',
    zIndex: 20,
  },
  videoErrorText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', textAlign: 'center' },

  overlayBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.64)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  overlayCard: {
    maxWidth: 420,
    width: '100%',
    backgroundColor: 'rgba(24, 24, 27, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: 16,
    paddingHorizontal: 24,
    paddingVertical: 20,
    alignItems: 'center',
    gap: 14,
  },
  waitingText: {
    color: '#FFFFFF',
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  readyButton: {
    backgroundColor: '#16A34A',
    paddingHorizontal: 26,
    paddingVertical: 14,
    borderRadius: 10,
  },
  readyButtonActive: {
    backgroundColor: '#0F766E',
    borderWidth: 2,
    borderColor: '#6EE7B7',
  },
  readyButtonDisabled: { opacity: 0.4 },
  readyButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '900' },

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
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 18,
    elevation: 10,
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

  footer: {
    minHeight: 38,
    backgroundColor: '#161618',
    borderTopWidth: 1,
    borderTopColor: '#27272A',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 4,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  footerScore: {
    fontSize: 17,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  footerRed: { color: '#F87171' },
  footerBlue: { color: '#60A5FA' },
  footerDash: { color: '#A1A1AA', fontSize: 16, fontWeight: '800' },
  footerFinishedPill: {
    marginLeft: 6,
    backgroundColor: '#A21D22',
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 999,
  },
  footerFinishedText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },
  errorText: {
    color: '#FFFFFF',
    backgroundColor: '#B00020',
    paddingHorizontal: 8,
    fontSize: 12,
    fontWeight: '700',
    borderRadius: 4,
  },
});
