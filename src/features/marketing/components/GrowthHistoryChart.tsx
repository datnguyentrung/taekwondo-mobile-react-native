import { useMemo, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Svg, {
  Circle,
  Line,
  Polygon,
  Polyline,
  Text as SvgText,
} from "react-native-svg";

import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, effects, hexToRgba, radii } from "@/theme";
import { contentGrowthScale, formatViewTick, isValidViewCount } from "../domain/contentGrowthScale";
import {
  formatDeltaBadge,
  formatMetricNumber,
  formatSnapshotDateTime,
  formatSnapshotShortDate,
  type AnnotatedSnapshot,
  type MetricKey,
} from "../domain/contentGrowthHistory";

interface ChartPoint {
  x: number;
  y: number;
  value: number;
  capturedAt: string;
  delta: number | null;
  isFirst: boolean;
}

export function GrowthHistoryChart({
  snapshotsDesc,
  metricKey,
  legendLabel,
}: {
  snapshotsDesc: AnnotatedSnapshot[];
  metricKey: MetricKey;
  legendLabel: string;
}) {
  const { width } = useWindowDimensions();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const chartWidth = Math.max(260, Math.min(width - 64, 560));
  const chartHeight = 200;

  // Chronological order (oldest -> newest)
  const chronological = useMemo(
    () =>
      [...snapshotsDesc]
        .reverse()
        .filter((item) => isValidViewCount(item.snapshot[metricKey])),
    [snapshotsDesc, metricKey],
  );

  const values = useMemo(
    () => chronological.map((item) => item.snapshot[metricKey] as number),
    [chronological, metricKey],
  );

  const { max, ticks } = useMemo(() => contentGrowthScale(values), [values]);

  const padLeft = Math.max(36, ...ticks.map((t) => formatViewTick(t).length * 7 + 10));
  const padRight = 18;
  const padTop = 22;
  const padBottom = 28;
  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;

  const points = useMemo<ChartPoint[]>(() => {
    if (chronological.length === 0) return [];
    const timestamps = chronological.map((item) => new Date(item.snapshot.capturedAt).getTime());
    const minTs = Math.min(...timestamps);
    const maxTs = Math.max(...timestamps);
    const span = maxTs - minTs;

    return chronological.map((item, idx) => {
      const value = item.snapshot[metricKey] as number;
      const xRatio =
        chronological.length === 1
          ? 0.5
          : span > 0
            ? (timestamps[idx] - minTs) / span
            : idx / (chronological.length - 1);
      const x = padLeft + xRatio * plotW;
      const y = padTop + plotH - (Math.min(value, max) / max) * plotH;
      return {
        x,
        y,
        value,
        capturedAt: item.snapshot.capturedAt,
        delta: item.deltas[metricKey].delta,
        isFirst: item.isFirst,
      };
    });
  }, [chronological, metricKey, max, padLeft, padTop, plotW, plotH]);

  // Limit X-axis labels to at most 4 non-overlapping ticks
  const xLabels = useMemo(() => {
    if (points.length === 0) return [];
    if (points.length === 1) {
      return [{ x: points[0].x, label: formatSnapshotShortDate(points[0].capturedAt) }];
    }
    const maxLabels = 4;
    const minSpacing = 48;
    const chosen: { x: number; label: string }[] = [];
    for (let i = 0; i < points.length; i++) {
      const isEdge = i === 0 || i === points.length - 1;
      const label = formatSnapshotShortDate(points[i].capturedAt);
      const last = chosen[chosen.length - 1];
      if (isEdge) {
        if (last && points[i].x - last.x < minSpacing && chosen.length > 1) {
          chosen[chosen.length - 1] = { x: points[i].x, label };
        } else if (!last || points[i].x - last.x >= 24) {
          chosen.push({ x: points[i].x, label });
        }
      } else if (chosen.length < maxLabels - 1 && (!last || points[i].x - last.x >= minSpacing)) {
        if (!last || last.label !== label) {
          chosen.push({ x: points[i].x, label });
        }
      }
    }
    return chosen;
  }, [points]);

  if (points.length === 0) {
    return (
      <View style={styles.card}>
        <ThemedText type="bodySmall" style={styles.emptyText}>
          Chưa có dữ liệu cho chỉ số này.
        </ThemedText>
      </View>
    );
  }

  const linePoints = points.map((p) => `${p.x},${p.y}`).join(" ");
  const baselineY = padTop + plotH;
  const areaPoints =
    points.length > 1
      ? `${points[0].x},${baselineY} ${linePoints} ${points[points.length - 1].x},${baselineY}`
      : "";

  const activePoint =
    selectedIndex != null && selectedIndex >= 0 && selectedIndex < points.length
      ? points[selectedIndex]
      : null;

  const lineColor = Colors.light.info;
  const areaFill = hexToRgba(Colors.light.info, 0.12);
  const gridColor = hexToRgba(Colors.light.divider, 0.55);

  return (
    <View style={styles.card}>
      {activePoint ? (
        <View style={styles.tooltipBox}>
          <ThemedText type="caption" style={styles.tooltipTime}>
            {formatSnapshotDateTime(activePoint.capturedAt)}
          </ThemedText>
          <View style={styles.tooltipRow}>
            <ThemedText type="featureLabel">
              {formatMetricNumber(activePoint.value)}
            </ThemedText>
            {!activePoint.isFirst ? (
              <ThemedText
                type="caption"
                style={[
                  styles.tooltipDelta,
                  {
                    color:
                      (activePoint.delta ?? 0) > 0
                        ? Colors.light.success
                        : (activePoint.delta ?? 0) < 0
                          ? Colors.light.error
                          : Colors.light.textSecondary,
                  },
                ]}
              >
                {formatDeltaBadge(activePoint.delta)}
              </ThemedText>
            ) : null}
          </View>
        </View>
      ) : null}

      <Svg width={chartWidth} height={chartHeight}>
        {ticks.map((tick) => {
          const y = padTop + plotH - (tick / max) * plotH;
          return (
            <Line
              key={`grid-${tick}`}
              x1={padLeft}
              y1={y}
              x2={chartWidth - padRight}
              y2={y}
              stroke={gridColor}
              strokeDasharray="3,3"
              strokeWidth={1}
            />
          );
        })}

        {ticks.map((tick) => {
          const y = padTop + plotH - (tick / max) * plotH;
          return (
            <SvgText
              key={`ylabel-${tick}`}
              x={padLeft - 6}
              y={y + 4}
              fontSize={10}
              fill={Colors.light.textSecondary}
              textAnchor="end"
            >
              {formatViewTick(tick)}
            </SvgText>
          );
        })}

        {xLabels.map((lbl, idx) => (
          <SvgText
            key={`xlabel-${idx}`}
            x={lbl.x}
            y={chartHeight - 6}
            fontSize={10}
            fill={Colors.light.textSecondary}
            textAnchor="middle"
          >
            {lbl.label}
          </SvgText>
        ))}

        {areaPoints ? <Polygon points={areaPoints} fill={areaFill} /> : null}

        {points.length > 1 ? (
          <Polyline
            points={linePoints}
            fill="none"
            stroke={lineColor}
            strokeWidth={2.2}
          />
        ) : null}

        {points.map((point, idx) => {
          const isSelected = selectedIndex === idx;
          return (
            <Circle
              key={`dot-${idx}`}
              cx={point.x}
              cy={point.y}
              r={isSelected ? 5.5 : 3.5}
              fill={isSelected ? Colors.light.surface : lineColor}
              stroke={lineColor}
              strokeWidth={isSelected ? 2.5 : 0}
            />
          );
        })}

        {points.map((point, idx) => (
          <Circle
            key={`hit-${idx}`}
            cx={point.x}
            cy={point.y}
            r={16}
            fill="transparent"
            onPress={() => setSelectedIndex((prev) => (prev === idx ? null : idx))}
          />
        ))}
      </Svg>

      <View style={styles.legendRow}>
        <View style={[styles.legendDot, { backgroundColor: lineColor }]} />
        <ThemedText type="caption" style={styles.legendLabel}>
          {legendLabel}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    padding: 14,
    ...effects.soft,
  },
  emptyText: {
    color: Colors.light.textSecondary,
    textAlign: "center",
    paddingVertical: 20,
  },
  tooltipBox: {
    alignSelf: "flex-start",
    backgroundColor: Colors.light.background,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 4,
  },
  tooltipTime: {
    color: Colors.light.textSecondary,
  },
  tooltipRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  tooltipDelta: {
    fontWeight: "600",
  },
  legendRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendLabel: {
    color: Colors.light.textSecondary,
  },
});
