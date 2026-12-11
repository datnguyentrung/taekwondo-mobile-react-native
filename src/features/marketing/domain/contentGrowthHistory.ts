import type { ContentMetricSnapshot } from "../api/marketing.api";

export type MetricKey =
  | "viewCount"
  | "likeCount"
  | "commentCount"
  | "shareCount"
  | "reachCount";

export interface MetricOption {
  key: MetricKey;
  label: string;
  unit: string;
  legendLabel: string;
}

export const METRIC_OPTIONS: readonly MetricOption[] = [
  { key: "viewCount", label: "Lượt xem", unit: "lượt xem", legendLabel: "Lượt xem tích lũy" },
  { key: "likeCount", label: "Lượt thích", unit: "lượt thích", legendLabel: "Lượt thích tích lũy" },
  { key: "commentCount", label: "Bình luận", unit: "bình luận", legendLabel: "Bình luận tích lũy" },
  { key: "shareCount", label: "Chia sẻ", unit: "chia sẻ", legendLabel: "Chia sẻ tích lũy" },
  { key: "reachCount", label: "Tiếp cận", unit: "tiếp cận", legendLabel: "Tiếp cận tích lũy" },
];

export type DeltaDirection = "up" | "down" | "flat";

export interface MetricDelta {
  delta: number | null;
  direction: DeltaDirection;
}

export interface AnnotatedSnapshot {
  snapshot: ContentMetricSnapshot;
  dateKey: string;
  timeLabel: string;
  isLatest: boolean;
  isFirst: boolean;
  deltas: Record<MetricKey, MetricDelta>;
}

export interface SnapshotDateGroup {
  dateLabel: string;
  items: AnnotatedSnapshot[];
}

export interface GrowthOverview {
  firstDateLabel: string;
  lastDateLabel: string;
  currentValue: number | null;
  initialValue: number | null;
  absoluteDelta: number | null;
  percentChange: number | null;
  direction: DeltaDirection;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function formatSnapshotDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function formatSnapshotShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(5, 10);
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}`;
}

export function formatSnapshotTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(11, 16);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function formatSnapshotDateTime(iso: string): string {
  return `${formatSnapshotDate(iso)} ${formatSnapshotTime(iso)}`;
}

export function formatPercentVi(value: number): string {
  const sign = value > 0 ? "+" : value < 0 ? "-" : "";
  const formatted = Math.abs(value).toFixed(1).replace(".", ",");
  return `${sign}${formatted}%`;
}

export function formatMetricNumber(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return value.toLocaleString("vi-VN");
}

export function formatDeltaBadge(delta: number | null, compact = false): string {
  if (delta == null) return "—";
  if (delta === 0) return compact ? "—" : "Không đổi";
  const sign = delta > 0 ? "+" : "-";
  return `${sign}${Math.abs(delta).toLocaleString("vi-VN")}`;
}

export function computeGrowthOverview(
  snapshotsDesc: ContentMetricSnapshot[],
  metricKey: MetricKey,
): GrowthOverview | null {
  if (snapshotsDesc.length === 0) return null;
  const latest = snapshotsDesc[0];
  const oldest = snapshotsDesc[snapshotsDesc.length - 1];
  const currentValue = latest[metricKey];
  const initialValue = oldest[metricKey];
  const absoluteDelta =
    currentValue != null && initialValue != null ? currentValue - initialValue : null;
  const percentChange =
    absoluteDelta != null && initialValue != null && initialValue > 0
      ? (absoluteDelta / initialValue) * 100
      : null;
  const direction: DeltaDirection =
    absoluteDelta == null || absoluteDelta === 0
      ? "flat"
      : absoluteDelta > 0
        ? "up"
        : "down";

  return {
    firstDateLabel: formatSnapshotDate(oldest.capturedAt),
    lastDateLabel: formatSnapshotDate(latest.capturedAt),
    currentValue,
    initialValue,
    absoluteDelta,
    percentChange,
    direction,
  };
}

export function computeSnapshotDeltas(
  snapshotsDesc: ContentMetricSnapshot[],
): AnnotatedSnapshot[] {
  return snapshotsDesc.map((snapshot, index) => {
    const previous = index < snapshotsDesc.length - 1 ? snapshotsDesc[index + 1] : null;
    const isFirst = previous === null;
    const deltas = {} as Record<MetricKey, MetricDelta>;
    for (const option of METRIC_OPTIONS) {
      const cur = snapshot[option.key];
      const prev = previous?.[option.key] ?? null;
      if (isFirst || cur == null || prev == null) {
        deltas[option.key] = { delta: null, direction: "flat" };
      } else {
        const diff = cur - prev;
        deltas[option.key] = {
          delta: diff,
          direction: diff > 0 ? "up" : diff < 0 ? "down" : "flat",
        };
      }
    }
    return {
      snapshot,
      dateKey: formatSnapshotDate(snapshot.capturedAt),
      timeLabel: formatSnapshotTime(snapshot.capturedAt),
      isLatest: index === 0,
      isFirst,
      deltas,
    };
  });
}

export function groupSnapshotsByDate(
  annotated: AnnotatedSnapshot[],
): SnapshotDateGroup[] {
  const groups = new Map<string, AnnotatedSnapshot[]>();
  for (const item of annotated) {
    const list = groups.get(item.dateKey);
    if (list) list.push(item);
    else groups.set(item.dateKey, [item]);
  }
  return Array.from(groups.entries()).map(([dateLabel, items]) => ({
    dateLabel,
    items,
  }));
}
