import type { PracticeStatus } from './practice.types';
import { expectedPositionMs, RESEEK_COOLDOWN_MS, shouldReseek, syncPlaybackRate } from './practiceSync';

type Player = {
  currentTime: number;
  playbackRate: number;
  readonly playing: boolean;
  readonly status: string;
  readonly duration: number;
  play(): void;
  pause(): void;
};

type Timeline = { status: PracticeStatus; mediaOffsetMs: number; receivedAt: number; timelineVersion?: number; source?: string | null };

/** One controller per video source; snapshots and the timer share the same seek guard. */
export function createPracticeVideoSync(player: Player, now: () => number = () => performance.now()) {
  let phase: PracticeStatus | undefined;
  let alignStart = false;
  let lastSeekAt = -Infinity;
  let version: number | undefined;
  let alignControl = false;
  let source: string | null | undefined;

  const rate = (value: number) => {
    if (player.playbackRate !== value) player.playbackRate = value;
  };

  return (timeline: Timeline) => {
    if (timeline.source !== source) {
      source = timeline.source;
      phase = undefined;
      lastSeekAt = -Infinity;
      rate(1);
    }
    if (timeline.timelineVersion !== version) {
      version = timeline.timelineVersion;
      alignControl = true;
    }
    if (timeline.status !== phase) {
      alignControl = true;
      alignStart = timeline.status === 'RUNNING';
      phase = timeline.status;
    }
    if (timeline.status !== 'RUNNING') {
      rate(1);
      if (player.playing) player.pause();
    }
    // Loading/seek recovery is not a new start. Wait for the native ready event.
    if (player.status !== 'readyToPlay') return;
    const time = now();
    const target = expectedPositionMs(timeline.status, timeline.mediaOffsetMs, timeline.receivedAt, time);
    const current = player.currentTime * 1000;
    const sinceSeek = time - lastSeekAt;

    if (alignControl) {
      rate(1);
      if (Math.abs(current - target) > 50) {
        lastSeekAt = time;
        player.currentTime = Math.max(0, target) / 1000;
      }
      alignControl = false;
      alignStart = false;
      if (timeline.status === 'RUNNING' && !player.playing) player.play();
      return;
    }
    if (timeline.status !== 'RUNNING') {
      if (timeline.status !== 'FINISHED' && timeline.status !== 'CLOSED'
        && Math.abs(current - target) > 50 && sinceSeek >= RESEEK_COOLDOWN_MS) {
        lastSeekAt = time;
        player.currentTime = Math.max(0, target) / 1000;
      }
      return;
    }
    if (!alignStart && player.duration > 0 && current >= player.duration * 1000 - 50) {
      rate(1);
      return;
    }
    // Native seek is asynchronous. Never queue more seeks while the last one settles.
    if (sinceSeek < RESEEK_COOLDOWN_MS) return;
    if (shouldReseek(current, target, sinceSeek, alignStart)) {
      rate(1);
      lastSeekAt = time;
      player.currentTime = Math.max(0, target) / 1000;
    } else {
      rate(syncPlaybackRate(current, target));
    }
    alignStart = false;
    if (!player.playing) player.play();
  };
}
