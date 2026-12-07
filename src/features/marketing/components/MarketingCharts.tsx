import { StyleSheet, useWindowDimensions, View } from "react-native";
import Svg, { Circle, Line, Polyline, Rect, Text as SvgText } from "react-native-svg";

import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, hexToRgba, radii } from "@/theme";
import type {
  ContentGrowthPoint,
  EnrollmentTrendPoint,
  StaffMonthlyTrendPoint,
} from "../domain/marketing.types";

const CHART_COLORS = {
  enrolled: Colors.light.info,
  trial: Colors.light.success,
  paid: "#EA580C",
  grid: hexToRgba(Colors.light.divider, 0.55),
};

export function EnrollmentTrendLineChart({
  data,
}: {
  data: EnrollmentTrendPoint[];
}) {
  const { width } = useWindowDimensions();
  const chartWidth = Math.max(260, Math.min(width - 72, 560));
  const chartHeight = 180;
  const padLeft = 28;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 26;
  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;

  const maxValue = 28;
  const yTicks = [0, 7, 14, 21, 28];

  const getX = (index: number) =>
    data.length <= 1 ? padLeft + plotW / 2 : padLeft + (index / (data.length - 1)) * plotW;
  const getY = (val: number) => padTop + plotH - (Math.min(val, maxValue) / maxValue) * plotH;

  const buildPoints = (selector: (item: EnrollmentTrendPoint) => number) =>
    data.map((d, i) => `${getX(i)},${getY(selector(d))}`).join(" ");

  return (
    <View style={styles.chartCard}>
      <Svg width={chartWidth} height={chartHeight}>
        {yTicks.map((tick) => {
          const y = getY(tick);
          return (
            <Line
              key={`grid-${tick}`}
              x1={padLeft}
              y1={y}
              x2={chartWidth - padRight}
              y2={y}
              stroke={CHART_COLORS.grid}
              strokeDasharray="3,3"
              strokeWidth={1}
            />
          );
        })}

        {yTicks.map((tick) => (
          <SvgText
            key={`label-${tick}`}
            x={padLeft - 6}
            y={getY(tick) + 4}
            fontSize={10}
            fill={Colors.light.textSecondary}
            textAnchor="end"
          >
            {tick}
          </SvgText>
        ))}

        {data.map((d, i) => (
          <SvgText
            key={`x-${d.label}`}
            x={getX(i)}
            y={chartHeight - 6}
            fontSize={10}
            fill={Colors.light.textSecondary}
            textAnchor="middle"
          >
            {d.label}
          </SvgText>
        ))}

        <Polyline
          points={buildPoints((d) => d.enrolled)}
          fill="none"
          stroke={CHART_COLORS.enrolled}
          strokeWidth={2}
        />
        <Polyline
          points={buildPoints((d) => d.trial)}
          fill="none"
          stroke={CHART_COLORS.trial}
          strokeWidth={2}
        />
        <Polyline
          points={buildPoints((d) => d.paid)}
          fill="none"
          stroke={CHART_COLORS.paid}
          strokeWidth={2}
        />

        {data.map((d, i) => (
          <Circle
            key={`c-enr-${i}`}
            cx={getX(i)}
            cy={getY(d.enrolled)}
            r={3.5}
            fill={CHART_COLORS.enrolled}
          />
        ))}
        {data.map((d, i) => (
          <Circle
            key={`c-tri-${i}`}
            cx={getX(i)}
            cy={getY(d.trial)}
            r={3.5}
            fill={CHART_COLORS.trial}
          />
        ))}
        {data.map((d, i) => (
          <Circle
            key={`c-paid-${i}`}
            cx={getX(i)}
            cy={getY(d.paid)}
            r={3.5}
            fill={CHART_COLORS.paid}
          />
        ))}
      </Svg>

      <View style={styles.legendRow}>
        <LegendDot color={CHART_COLORS.enrolled} label="Ghi danh" />
        <LegendDot color={CHART_COLORS.trial} label="Tập thử" />
        <LegendDot color={CHART_COLORS.paid} label="Đã đóng phí" />
      </View>
    </View>
  );
}

export function ContentGrowthLineChart({
  data,
}: {
  data: ContentGrowthPoint[];
}) {
  const { width } = useWindowDimensions();
  const chartWidth = Math.max(260, Math.min(width - 72, 560));
  const chartHeight = 180;
  const padLeft = 36;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 26;
  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;

  data=data.filter(d=>d.views!==null);
  if(!data.length)return <ThemedText type="bodySmall">Chưa có dữ liệu lượt xem.</ThemedText>;
  const maxViews = Math.max(20000, ...data.map((d) => d.views??0));
  const yTicks = [0, 5000, 10000, 15000, 20000];

  const getX = (index: number) =>
    data.length <= 1 ? padLeft + plotW / 2 : padLeft + (index / (data.length - 1)) * plotW;
  const getY = (val: number) => padTop + plotH - (Math.min(val, maxViews) / maxViews) * plotH;

  const points = data.map((d, i) => `${getX(i)},${getY(d.views??0)}`).join(" ");

  return (
    <View style={styles.chartCard}>
      <Svg width={chartWidth} height={chartHeight}>
        {yTicks.map((tick) => {
          const y = getY(tick);
          return (
            <Line
              key={`cgrid-${tick}`}
              x1={padLeft}
              y1={y}
              x2={chartWidth - padRight}
              y2={y}
              stroke={CHART_COLORS.grid}
              strokeDasharray="3,3"
              strokeWidth={1}
            />
          );
        })}

        {yTicks.map((tick) => (
          <SvgText
            key={`clabel-${tick}`}
            x={padLeft - 6}
            y={getY(tick) + 4}
            fontSize={10}
            fill={Colors.light.textSecondary}
            textAnchor="end"
          >
            {tick === 0 ? "0" : `${tick / 1000} N`}
          </SvgText>
        ))}

        {data.map((d, i) => (
          <SvgText
            key={`cx-${d.date}`}
            x={getX(i)}
            y={chartHeight - 6}
            fontSize={10}
            fill={Colors.light.textSecondary}
            textAnchor="middle"
          >
            {d.date}
          </SvgText>
        ))}

        {data.length > 1 ? (
          <Polyline
            points={points}
            fill="none"
            stroke={Colors.light.info}
            strokeWidth={2}
          />
        ) : null}

        {data.map((d, i) => (
          <Circle
            key={`cdot-${i}`}
            cx={getX(i)}
            cy={getY(d.views??0)}
            r={3.5}
            fill={Colors.light.info}
          />
        ))}
      </Svg>
    </View>
  );
}

export function StaffMonthlyBarChart({
  data,
}: {
  data: StaffMonthlyTrendPoint[];
}) {
  const { width } = useWindowDimensions();
  const chartWidth = Math.max(260, Math.min(width - 72, 560));
  const chartHeight = 180;
  const padLeft = 28;
  const padRight = 10;
  const padTop = 14;
  const padBottom = 26;
  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;

  const maxVal = 16;
  const yTicks = [0, 4, 8, 12, 16];
  const slotW = plotW / Math.max(1, data.length);
  const barW = Math.min(34, slotW * 0.62);

  const getY = (val: number) => padTop + plotH - (Math.min(val, maxVal) / maxVal) * plotH;

  return (
    <View style={styles.chartCard}>
      <Svg width={chartWidth} height={chartHeight}>
        {yTicks.map((tick) => {
          const y = getY(tick);
          return (
            <Line
              key={`bgrid-${tick}`}
              x1={padLeft}
              y1={y}
              x2={chartWidth - padRight}
              y2={y}
              stroke={CHART_COLORS.grid}
              strokeDasharray="3,3"
              strokeWidth={1}
            />
          );
        })}

        {yTicks.map((tick) => (
          <SvgText
            key={`blabel-${tick}`}
            x={padLeft - 6}
            y={getY(tick) + 4}
            fontSize={10}
            fill={Colors.light.textSecondary}
            textAnchor="end"
          >
            {tick}
          </SvgText>
        ))}

        {data.map((d, i) => {
          const barX = padLeft + i * slotW + (slotW - barW) / 2;
          const barY = getY(d.paidCount);
          const barH = Math.max(4, padTop + plotH - barY);
          return (
            <Rect
              key={`bar-${d.month}`}
              x={barX}
              y={barY}
              width={barW}
              height={barH}
              rx={6}
              fill={Colors.light.info}
            />
          );
        })}

        {data.map((d, i) => (
          <SvgText
            key={`bx-${d.month}`}
            x={padLeft + i * slotW + slotW / 2}
            y={chartHeight - 6}
            fontSize={10}
            fill={Colors.light.textSecondary}
            textAnchor="middle"
          >
            {d.month}
          </SvgText>
        ))}
      </Svg>
    </View>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <ThemedText type="caption" style={styles.legendLabel}>
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  chartCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.65),
    padding: 14,
    alignItems: "center",
    gap: 10,
  },
  legendRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 18,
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
  legendLabel: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    fontWeight: "500",
  },
});
