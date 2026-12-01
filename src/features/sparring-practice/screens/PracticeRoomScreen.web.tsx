import { useCallback, useEffect, useRef, useState } from "react";
import { type LayoutChangeEvent, Pressable, StyleSheet, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { VideoView, useVideoPlayer } from "expo-video";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, radii } from "@/theme";
import { practiceApi } from "../data/practiceApi";
import {
  formatPracticeStatusLabel,
  getPracticeWinnerLabel,
  usePracticeCountdown,
} from "../hooks/usePracticeCountdown";
import { usePracticeRoom } from "../hooks/usePracticeRoom";

function seekPlayer(player: { currentTime: number }, timeInSeconds: number) {
  player.currentTime = timeInSeconds;
}

function PracticeVideo({
  source,
  status,
  mediaOffsetMs,
  onFinished,
  onAspectRatioChange,
}: {
  source: string;
  status: string;
  mediaOffsetMs: number;
  onFinished: () => void;
  onAspectRatioChange: (aspectRatio: number) => void;
}) {
  const videoViewRef = useRef<VideoView>(null);
  const player = useVideoPlayer(source, (p) => {
    p.loop = false;
  });

  useEffect(() => {
    const subscription = player.addListener("playToEnd", () => {
      player.pause();
      onFinished();
    });
    return () => subscription.remove();
  }, [onFinished, player]);

  useEffect(() => {
    if (status === "RUNNING") {
      seekPlayer(player, mediaOffsetMs / 1000);
      player.play();
      return;
    }
    player.pause();
    if (status === "PAUSED" || status === "WAITING" || status === "COUNTDOWN") {
      seekPlayer(player, mediaOffsetMs / 1000);
    }
  }, [mediaOffsetMs, player, status]);

  useEffect(() => {
    const videoEl = (
      videoViewRef.current as unknown as {
        nativeRef?: { current?: HTMLVideoElement | null };
      } | null
    )?.nativeRef?.current;
    if (!videoEl) return;

    const syncAspectRatio = () => {
      if (videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
        onAspectRatioChange(videoEl.videoWidth / videoEl.videoHeight);
      }
    };

    syncAspectRatio();
    videoEl.addEventListener("loadedmetadata", syncAspectRatio);
    videoEl.addEventListener("loadeddata", syncAspectRatio);
    videoEl.addEventListener("resize", syncAspectRatio);
    return () => {
      videoEl.removeEventListener("loadedmetadata", syncAspectRatio);
      videoEl.removeEventListener("loadeddata", syncAspectRatio);
      videoEl.removeEventListener("resize", syncAspectRatio);
    };
  }, [onAspectRatioChange, source]);

  return (
    <VideoView
      ref={videoViewRef}
      player={player}
      style={styles.videoPlayer}
      nativeControls
      contentFit="contain"
    />
  );
}

export function PracticeRoomScreen() {
  const { roomCode: raw } = useLocalSearchParams<{ roomCode: string }>();
  const roomCode = Array.isArray(raw) ? raw[0] : (raw ?? "");
  const { snapshot, operator, error, send } = usePracticeRoom(
    roomCode,
    "operator",
  );
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [videoAspectRatio, setVideoAspectRatio] = useState<number | null>(null);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });

  const countdownSeconds = usePracticeCountdown(
    snapshot.status,
    snapshot.countdownEndsAtEpochMs,
  );
  const isCountdown = snapshot.status === "COUNTDOWN";
  const isFinished =
    snapshot.status === "FINISHED" || snapshot.status === "CLOSED";
  const statusLabel = formatPracticeStatusLabel(
    snapshot.status,
    countdownSeconds,
  );
  const winnerLabel = getPracticeWinnerLabel(
    snapshot.redScore,
    snapshot.blueScore,
  );

  useEffect(() => {
    setVideoAspectRatio(null);
  }, [snapshot.videoUrl]);

  const handleStageLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setStageSize((prev) =>
      prev.width === width && prev.height === height ? prev : { width, height },
    );
  }, []);

  const fittedVideoFrameStyle =
    snapshot.videoUrl &&
    videoAspectRatio &&
    stageSize.width > 0 &&
    stageSize.height > 0
      ? videoAspectRatio > stageSize.width / stageSize.height
        ? {
            width: stageSize.width,
            height: Math.round(stageSize.width / videoAspectRatio),
          }
        : {
            width: Math.round(stageSize.height * videoAspectRatio),
            height: stageSize.height,
          }
      : styles.videoFrameFallback;

  const finishVideo = useCallback(() => {
    if (operator && snapshot.status === "RUNNING") {
      send({ type: "videoEnded" });
    }
  }, [operator, send, snapshot.status]);

  const upload = async () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "video/mp4";
    input.onchange = async () => {
      const file = input.files?.[0];
      const probe = document.createElement("video");
      if (!file) return;
      if (
        file.type !== "video/mp4" ||
        !probe.canPlayType(file.type) ||
        file.size > 524_288_000
      ) {
        setUploadError(
          "Chỉ nhận video MP4 có thể phát trên trình duyệt, tối đa 500 MB.",
        );
        return;
      }
      setUploading(true);
      setUploadError(null);
      try {
        const grant = await practiceApi.uploadUrl(roomCode);
        const response = await fetch(grant.uploadUrl, {
          method: "PUT",
          headers: { "content-type": "video/mp4" },
          body: file,
        });
        if (!response.ok) throw new Error("storage-upload-failed");
        await practiceApi.uploadComplete(roomCode, grant.objectPath);
      } catch {
        setUploadError(
          'Không thể tải video. Kiểm tra bucket Supabase private "sparring-practice-videos" và cấu hình backend.',
        );
      } finally {
        setUploading(false);
      }
    };
    input.click();
  };

  const startButtonLabel =
    snapshot.status === "PAUSED"
      ? "TIẾP TỤC"
      : isCountdown
        ? `ĐANG ĐẾM NGƯỢC (${countdownSeconds ?? 3}s)…`
        : snapshot.status === "RUNNING"
          ? "ĐANG CHẤM ĐIỂM"
          : isFinished
            ? "ĐÃ KẾT THÚC"
            : "BẮT ĐẦU";

  return (
    <View style={styles.page}>
      <View style={styles.header}>
        <ThemedText style={styles.title}>
          TẬP LÀM TRỌNG TÀI · PHÒNG {roomCode}
        </ThemedText>
        <View style={styles.headerStatusBadge}>
          <ThemedText style={styles.status}>{statusLabel}</ThemedText>
        </View>
      </View>
      <View style={styles.content}>
        <View style={styles.videoStage} onLayout={handleStageLayout}>
          <View style={[styles.videoFrame, fittedVideoFrameStyle]}>
            {snapshot.videoUrl ? (
              <PracticeVideo
                source={snapshot.videoUrl}
                status={snapshot.status}
                mediaOffsetMs={snapshot.mediaOffsetMs}
                onFinished={finishVideo}
                onAspectRatioChange={setVideoAspectRatio}
              />
            ) : (
              <ThemedText style={styles.emptyVideoText}>Chưa có video</ThemedText>
            )}

            {isCountdown ? (
              <View style={styles.countdownOverlay}>
                <ThemedText style={styles.countdownEyebrow}>
                  CHUẨN BỊ BẮT ĐẦU
                </ThemedText>
                <View style={styles.countdownRing}>
                  <ThemedText style={styles.countdownDigit}>
                    {countdownSeconds ?? 3}
                  </ThemedText>
                </View>
                <ThemedText style={styles.countdownSubtext}>
                  Video và chấm điểm sẽ tự động chạy khi hết đếm ngược
                </ThemedText>
              </View>
            ) : null}

            {isFinished ? (
              <View style={styles.finishedOverlay}>
                <View style={styles.finishedCard}>
                  <View style={styles.finishedBadge}>
                    <ThemedText style={styles.finishedBadgeText}>
                      {snapshot.status === "CLOSED"
                        ? "PHÒNG ĐÃ ĐÓNG"
                        : winnerLabel}
                    </ThemedText>
                  </View>
                  <ThemedText style={styles.finishedTitle}>KẾT THÚC</ThemedText>
                  <View style={styles.finishedScoreRow}>
                    <View style={[styles.scoreBox, styles.redScoreBox]}>
                      <ThemedText style={styles.scoreSideLabel}>ĐỎ</ThemedText>
                      <ThemedText style={styles.scoreBoxValue}>
                        {snapshot.redScore}
                      </ThemedText>
                    </View>
                    <ThemedText style={styles.scoreDash}>—</ThemedText>
                    <View style={[styles.scoreBox, styles.blueScoreBox]}>
                      <ThemedText style={styles.scoreSideLabel}>XANH</ThemedText>
                      <ThemedText style={styles.scoreBoxValue}>
                        {snapshot.blueScore}
                      </ThemedText>
                    </View>
                  </View>
                </View>
              </View>
            ) : null}
          </View>
        </View>
        <View style={styles.panel}>
          <View style={styles.scoreHeaderCard}>
            <ThemedText type="subtitle">
              Điểm: Đỏ {snapshot.redScore} — {snapshot.blueScore} Xanh
            </ThemedText>
            {isFinished ? (
              <View style={styles.panelFinishedPill}>
                <ThemedText style={styles.panelFinishedText}>
                  KẾT THÚC · {winnerLabel}
                </ThemedText>
              </View>
            ) : null}
          </View>
          <ThemedText>
            Đồng thuận {snapshot.consensusJudges}/{snapshot.maximumJudges} · cửa
            sổ {snapshot.scoringWindowSeconds}s
          </ThemedText>
          <View style={styles.judges}>
            {snapshot.judges.map((j) => (
              <View
                key={j.position}
                style={[
                  styles.judge,
                  j.connected ? styles.online : styles.offline,
                ]}
              >
                <ThemedText>
                  Giám định {j.position}:{" "}
                  {j.connected
                    ? j.ready
                      ? "Sẵn sàng"
                      : "Đang chờ"
                    : "Mất kết nối"}
                </ThemedText>
              </View>
            ))}
          </View>
          {operator ? (
            <>
              <Pressable
                onPress={() => void upload()}
                disabled={uploading || snapshot.videoUploaded}
                style={styles.action}
              >
                <ThemedText>
                  {uploading
                    ? "Đang tải video…"
                    : snapshot.videoUploaded
                      ? "Video đã sẵn sàng"
                      : "Tải video MP4"}
                </ThemedText>
              </Pressable>
              <Pressable
                disabled={!snapshot.canStart}
                onPress={() =>
                  send({
                    type: snapshot.status === "PAUSED" ? "resume" : "start",
                  })
                }
                style={[styles.start, !snapshot.canStart && styles.disabled]}
              >
                <ThemedText style={styles.startText}>
                  {startButtonLabel}
                </ThemedText>
              </Pressable>
              <Pressable
                onPress={() => send({ type: "reset" })}
                style={styles.action}
              >
                <ThemedText>Đặt lại kết quả</ThemedText>
              </Pressable>
            </>
          ) : null}
          {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}
          {uploadError ? (
            <ThemedText style={styles.error}>{uploadError}</ThemedText>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    height: "100%",
    maxHeight: "100%",
    overflow: "hidden",
    backgroundColor: Colors.light.background,
  },
  header: {
    height: 64,
    backgroundColor: "#A21D22",
    paddingHorizontal: 24,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: { color: "#fff", fontWeight: "800", fontSize: 20 },
  headerStatusBadge: {
    backgroundColor: "rgba(0, 0, 0, 0.25)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.3)",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  status: { color: "#fff", fontWeight: "800", fontSize: 13, letterSpacing: 0.6 },
  content: {
    flex: 1,
    minHeight: 0,
    flexDirection: "row",
    padding: 24,
    gap: 24,
  },
  videoStage: {
    flex: 2,
    minWidth: 0,
    minHeight: 0,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  videoFrame: {
    backgroundColor: "#111",
    borderRadius: radii.md,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  videoFrameFallback: {
    width: "100%",
    height: "100%",
  },
  videoPlayer: {
    width: "100%",
    height: "100%",
  },
  emptyVideoText: {
    color: "#fff",
  },

  countdownOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0, 0, 0, 0.72)",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    padding: 24,
  },
  countdownEyebrow: {
    color: "#FCD34D",
    fontSize: 16,
    fontWeight: "900",
    letterSpacing: 2.5,
  },
  countdownRing: {
    width: 156,
    height: 156,
    borderRadius: 78,
    backgroundColor: "rgba(162, 29, 34, 0.92)",
    borderWidth: 6,
    borderColor: "#FDE68A",
    alignItems: "center",
    justifyContent: "center",
  },
  countdownDigit: {
    color: "#FFFFFF",
    fontSize: 84,
    lineHeight: 96,
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
  },
  countdownSubtext: {
    color: "#E4E4E7",
    fontSize: 14,
    fontWeight: "600",
    textAlign: "center",
  },

  finishedOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0, 0, 0, 0.76)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  finishedCard: {
    minWidth: 320,
    backgroundColor: "rgba(24, 24, 27, 0.95)",
    borderWidth: 2,
    borderColor: "#F59E0B",
    borderRadius: 20,
    paddingHorizontal: 32,
    paddingVertical: 24,
    alignItems: "center",
    gap: 14,
  },
  finishedBadge: {
    backgroundColor: "rgba(245, 158, 11, 0.2)",
    borderWidth: 1,
    borderColor: "#F59E0B",
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 999,
  },
  finishedBadgeText: {
    color: "#FDE68A",
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 1.6,
  },
  finishedTitle: {
    color: "#FFFFFF",
    fontSize: 42,
    lineHeight: 48,
    fontWeight: "900",
    letterSpacing: 4,
  },
  finishedScoreRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
  },
  scoreBox: {
    minWidth: 110,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  redScoreBox: {
    backgroundColor: "rgba(220, 38, 38, 0.88)",
  },
  blueScoreBox: {
    backgroundColor: "rgba(37, 99, 235, 0.88)",
  },
  scoreSideLabel: {
    color: "rgba(255, 255, 255, 0.88)",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  scoreBoxValue: {
    color: "#FFFFFF",
    fontSize: 34,
    lineHeight: 40,
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
  },
  scoreDash: {
    color: "#A1A1AA",
    fontSize: 28,
    fontWeight: "900",
  },

  panel: { flex: 1, minWidth: 280, gap: 14 },
  scoreHeaderCard: {
    gap: 8,
  },
  panelFinishedPill: {
    alignSelf: "flex-start",
    backgroundColor: "#A21D22",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  panelFinishedText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1,
  },
  judges: { gap: 8 },
  judge: { padding: 10, borderRadius: radii.md },
  online: { backgroundColor: "#DDF6E7" },
  offline: { backgroundColor: "#F8D7DA" },
  action: {
    padding: 14,
    borderRadius: radii.md,
    backgroundColor: "#E6E6E6",
    alignItems: "center",
  },
  start: {
    padding: 16,
    borderRadius: radii.md,
    backgroundColor: Colors.light.success,
    alignItems: "center",
  },
  disabled: { opacity: 0.4 },
  startText: { color: "#fff", fontWeight: "900" },
  error: { color: Colors.light.primary },
});
