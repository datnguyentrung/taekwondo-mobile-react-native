import { StyleSheet, useWindowDimensions, View } from "react-native";
import Svg, { Circle, Line, Polyline, Text as SvgText } from "react-native-svg";

import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, hexToRgba, radii } from "@/theme";

export interface TrendLineChartPoint {
  label: string;
  value: number | null;
}

function defaultIsValid(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function defaultFormatTick(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(Math.round(value));
}

function computeScale(values: number[]): { max: number; ticks: number[] } {
  const rawMax = values.length > 0 ? Math.max(...values) : 0;
  const max = rawMax <= 0 ? 10 : Math.ceil((rawMax * 1.15) / 5) * 5;
  const step = max / 3;
  return {
    max,
    ticks: [0, Math.round(step), Math.round(step * 2), max],
  };
}

export function TrendLineChart({
  data,
  emptyMessage,
  legendLabel,
  color = Colors.light.info,
  showPointValues = true,
  formatValue = defaultFormatTick,
  scaleValues,
}: {
  data: TrendLineChartPoint[];
  emptyMessage: string;
  legendLabel?: string;
  color?: string;
  showPointValues?: boolean;
  formatValue?: (value: number) => string;
  scaleValues?: (values: number[]) => { max: number; ticks: number[] };
}) {
  const { width } = useWindowDimensions();
  const chartWidth = Math.max(260, Math.min(width - 72, 560));
  const chartHeight = 180;
  const validData = data.filter(
    (d): d is { label: string; value: number } => defaultIsValid(d.value),
  );

  if (validData.length === 0) {
    return (
      <View style={styles.emptyBox}>
        <ThemedText type="bodySmall" style={styles.emptyText}>
          {emptyMessage}
        </ThemedText>
      </View>
    );
  }

  const { max: maxVal, ticks: yTicks } = (scaleValues ?? computeScale)(
    validData.map((d) => d.value),
  );
  const longestTick = Math.max(...yTicks.map((t) => formatValue(t).length));
  const padLeft = Math.max(36, longestTick * 7 + 12);
  const padRight = 14;
  const padTop = 18;
  const padBottom = 26;
  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;

  const getX = (idx: number) => {
    if (validData.length <= 1) return padLeft + plotW / 2;
    return padLeft + (idx / (validData.length - 1)) * plotW;
  };
  const getY = (val: number) => padTop + plotH - (val / maxVal) * plotH;

  const points = validData
    .map((d, i) => `${getX(i)},${getY(d.value)}`)
    .join(" ");

  return (
    <View style={styles.chartCard}>
      <Svg width={chartWidth} height={chartHeight}>
        {yTicks.map((tick, idx) => {
          const y = getY(tick);
          return (
            <Line
              key={`grid-${idx}`}
              x1={padLeft}
              y1={y}
              x2={chartWidth - padRight}
              y2={y}
              stroke={hexToRgba(Colors.light.divider, 0.7)}
              strokeDasharray="3,3"
              strokeWidth={1}
            />
          );
        })}

        {yTicks.map((tick, idx) => (
          <SvgText
            key={`ylbl-${idx}`}
            x={padLeft - 6}
            y={getY(tick) + 4}
            fontSize={10}
            fill={Colors.light.textSecondary}
            textAnchor="end"
          >
            {formatValue(tick)}
          </SvgText>
        ))}

        {validData.map((d, i) => (
          <SvgText
            key={`xlbl-${d.label}-${i}`}
            x={getX(i)}
            y={chartHeight - 6}
            fontSize={10}
            fill={Colors.light.textSecondary}
            textAnchor="middle"
          >
            {d.label}
          </SvgText>
        ))}

        {validData.length > 1 ? (
          <Polyline
            points={points}
            fill="none"
            stroke={color}
            strokeWidth={2}
          />
        ) : null}

        {validData.map((d, i) => (
          <Circle
            key={`dot-${i}`}
            cx={getX(i)}
            cy={getY(d.value)}
            r={3.5}
            fill={color}
          />
        ))}

        {showPointValues
          ? validData.map((d, i) => (
              <SvgText
                key={`val-${i}`}
                x={getX(i)}
                y={Math.max(12, getY(d.value) - 8)}
                fontSize={10}
                fontWeight="600"
                fill={Colors.light.text}
                textAnchor="middle"
              >
                {formatValue(d.value)}
              </SvgText>
            ))
          : null}
      </Svg>

      {legendLabel ? (
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: color }]} />
            <ThemedText type="caption" style={styles.legendText}>
              {legendLabel}
            </ThemedText>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  chartCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.6),
    padding: 12,
    gap: 10,
  },
  emptyBox: {
    height: 120,
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.6),
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  emptyText: {
    color: Colors.light.textSecondary,
    textAlign: "center",
  },
  legendRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    color: Colors.light.textSecondary,
  },
});
