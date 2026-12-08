import { StyleSheet, useWindowDimensions, View } from "react-native";
import Svg, { Circle, Line, Polyline, Rect, Text as SvgText } from "react-native-svg";

import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, hexToRgba, radii } from "@/theme";
import { contentGrowthScale, formatViewTick, isValidViewCount } from "../domain/contentGrowthScale";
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

/** Font size 10: reserve up to 7px per character plus the label/grid gap. */
function countAxisPadding(ticks: number[]) {
  return Math.max(36, ...ticks.map(tick => formatViewTick(tick).length * 7 + 10));
}

export function EnrollmentTrendLineChart({ data }: { data: EnrollmentTrendPoint[] }) {
  const { width } = useWindowDimensions();
  const chartWidth = Math.max(260, Math.min(width - 72, 560));
  const chartHeight = 180;
  const series = [
    { key: 'enrolled', label: 'Ghi danh', color: CHART_COLORS.enrolled },
    { key: 'trial', label: 'Tập thử', color: CHART_COLORS.trial },
    { key: 'paid', label: 'Đã đóng phí', color: CHART_COLORS.paid },
  ] as const;
  const values = data.flatMap(row => series.map(item => row[item.key])).filter(isValidViewCount);
  const { max, ticks } = contentGrowthScale(values);
  const padLeft = countAxisPadding(ticks);
  const padRight = 14, padTop = 14, padBottom = 26;
  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;
  const getX = (i: number) => data.length <= 1 ? padLeft + plotW / 2 : padLeft + i / (data.length - 1) * plotW;
  const getY = (value: number) => padTop + plotH - value / max * plotH;
  if (!values.length) return <ThemedText type="bodySmall">Chưa có dữ liệu tuyển sinh.</ThemedText>;

  return <View style={styles.chartCard}>
    <Svg width={chartWidth} height={chartHeight}>
      {ticks.map(tick => <Line key={tick} x1={padLeft} x2={chartWidth - padRight} y1={getY(tick)} y2={getY(tick)} stroke={CHART_COLORS.grid} strokeDasharray="3,3" strokeWidth={1} />)}
      {ticks.map(tick => <SvgText key={tick} x={padLeft - 6} y={getY(tick) + 4} fontSize={10} fill={Colors.light.textSecondary} textAnchor="end">{formatViewTick(tick)}</SvgText>)}
      {data.map((row, i) => <SvgText key={i} x={getX(i)} y={chartHeight - 6} fontSize={10} fill={Colors.light.textSecondary} textAnchor="middle">{row.label}</SvgText>)}
      {series.map(item => {
        // Missing values break only their own series, without erasing other metrics.
        const segments: { x: number; y: number; val: number }[][] = [];
        data.forEach((row, i) => {
          const val = row[item.key];
          if (!isValidViewCount(val)) { if (segments.at(-1)?.length) segments.push([]); return; }
          if (!segments.length) segments.push([]);
          segments[segments.length - 1].push({ x: getX(i), y: getY(val), val });
        });
        return segments.flatMap((segment, i) => [
          segment.length > 1 ? <Polyline key={item.key + '-line-' + i} points={segment.map(p => p.x + ',' + p.y).join(' ')} fill="none" stroke={item.color} strokeWidth={2} /> : null,
          ...segment.map((point, j) => <Circle key={item.key + '-' + i + '-' + j} cx={point.x} cy={point.y} r={3.5} fill={item.color} />),
          ...segment.map((point, j) => <SvgText key={item.key + '-val-' + i + '-' + j} x={point.x} y={Math.max(12, point.y - 8)} fontSize={10} fontWeight="600" fill={item.color} textAnchor="middle">{formatViewTick(point.val)}</SvgText>),
        ]);
      })}
    </Svg>
    <View style={styles.legendRow}>{series.map(item => <LegendDot key={item.key} color={item.color} label={item.label} />)}</View>
  </View>;
}

export function ContentGrowthLineChart({
  data,
}: {
  data: ContentGrowthPoint[];
}) {
  const { width } = useWindowDimensions();
  const chartWidth = Math.max(260, Math.min(width - 72, 560));
  const chartHeight = 180;
  const validData = data.filter((d): d is ContentGrowthPoint & { views: number } => isValidViewCount(d.views));
  const { max: maxViews, ticks: yTicks } = contentGrowthScale(validData.map(d => d.views));
  const padLeft = countAxisPadding(yTicks);
  const padRight = 14;
  const padTop = 14;
  const padBottom = 26;
  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;

  if(!validData.length)return <ThemedText type="bodySmall">Chưa có dữ liệu lượt xem.</ThemedText>;

  const getX = (index: number) =>
    validData.length <= 1 ? padLeft + plotW / 2 : padLeft + (index / (validData.length - 1)) * plotW;
  const getY = (val: number) => padTop + plotH - (Math.min(val, maxViews) / maxViews) * plotH;

  const points = validData.map((d, i) => `${getX(i)},${getY(d.views)}`).join(" ");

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
            {formatViewTick(tick)}
          </SvgText>
        ))}

        {validData.map((d, i) => (
          <SvgText
            key={`cx-${d.date}-${i}`}
            x={getX(i)}
            y={chartHeight - 6}
            fontSize={10}
            fill={Colors.light.textSecondary}
            textAnchor="middle"
          >
            {d.date}
          </SvgText>
        ))}

        {validData.length > 1 ? (
          <Polyline
            points={points}
            fill="none"
            stroke={Colors.light.info}
            strokeWidth={2}
          />
        ) : null}

        {validData.map((d, i) => (
          <Circle
            key={`cdot-${i}`}
            cx={getX(i)}
            cy={getY(d.views)}
            r={3.5}
            fill={Colors.light.info}
          />
        ))}
        {validData.map((d, i) => (
          <SvgText
            key={`cval-${i}`}
            x={getX(i)}
            y={Math.max(12, getY(d.views) - 8)}
            fontSize={10}
            fontWeight="600"
            fill={Colors.light.text}
            textAnchor="middle"
          >
            {formatViewTick(d.views)}
          </SvgText>
        ))}
      </Svg>
    </View>
  );
}

export function StaffMonthlyBarChart({
  data: rawData,
}: {
  data: StaffMonthlyTrendPoint[];
}) {
  const { width } = useWindowDimensions();
  const chartWidth = Math.max(260, Math.min(width - 72, 560));
  const chartHeight = 180;
  const data = rawData.filter(d => isValidViewCount(d.paidCount));
  const { max: maxVal, ticks: yTicks } = contentGrowthScale(data.map(d => d.paidCount));
  const padLeft = countAxisPadding(yTicks);
  const padRight = 10;
  const padTop = 14;
  const padBottom = 26;
  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;


  const slotW = plotW / Math.max(1, data.length);
  const barW = Math.min(34, slotW * 0.62);

  const getY = (val: number) => padTop + plotH - (Math.min(val, maxVal) / maxVal) * plotH;

  if (!data.length) return <ThemedText type="bodySmall">Chưa có dữ liệu đóng phí theo tháng.</ThemedText>;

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
            {formatViewTick(tick)}
          </SvgText>
        ))}

        {data.map((d, i) => {
          const barX = padLeft + i * slotW + (slotW - barW) / 2;
          const barY = getY(d.paidCount);
          const barH = padTop + plotH - barY;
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

export function ChannelViewsTrendChart({
  data: rawData,
}: {
  data: { label: string; views: number }[];
}) {
  const { width } = useWindowDimensions();
  const data = rawData.filter(d => isValidViewCount(d.views));
  if (data.length === 0) {
    return (
      <View style={styles.chartCard}>
        <ThemedText type="bodySmall" style={{ color: Colors.light.textSecondary }}>
          Chưa có dữ liệu lượt xem trong khoảng thời gian này.
        </ThemedText>
      </View>
    );
  }

  const chartWidth = Math.max(260, Math.min(width - 64, 560));
  const chartHeight = 190;
  const { max: maxTick, ticks: yTicks } = contentGrowthScale(data.map(d => d.views));
  const padLeft = countAxisPadding(yTicks);
  const padRight = 14;
  const padTop = 14;
  const padBottom = 26;
  const plotW = chartWidth - padLeft - padRight;
  const plotH = chartHeight - padTop - padBottom;


  const getX = (index: number) =>
    data.length <= 1 ? padLeft + plotW / 2 : padLeft + (index / (data.length - 1)) * plotW;
  const getY = (val: number) =>
    padTop + plotH - (Math.min(Math.max(0, val), maxTick) / maxTick) * plotH;

  const points = data.map((d, i) => `${getX(i)},${getY(d.views)}`).join(" ");

  return (
    <View style={styles.chartCard}>
      <Svg width={chartWidth} height={chartHeight}>
        {yTicks.map((tick) => {
          const y = getY(tick);
          return (
            <Line
              key={`chgrid-${tick}`}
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
            key={`chlabel-${tick}`}
            x={padLeft - 6}
            y={getY(tick) + 4}
            fontSize={10}
            fill={Colors.light.textSecondary}
            textAnchor="end"
          >
            {formatViewTick(tick)}
          </SvgText>
        ))}

        {data.map((d, i) => (
          <SvgText
            key={`chx-${d.label}-${i}`}
            x={getX(i)}
            y={chartHeight - 6}
            fontSize={10}
            fill={Colors.light.textSecondary}
            textAnchor="middle"
          >
            {d.label}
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
            key={`chdot-${i}`}
            cx={getX(i)}
            cy={getY(d.views)}
            r={3.5}
            fill={Colors.light.info}
          />
        ))}
        {data.map((d, i) => (
          <SvgText
            key={`chval-${i}`}
            x={getX(i)}
            y={Math.max(12, getY(d.views) - 8)}
            fontSize={10}
            fontWeight="600"
            fill={Colors.light.text}
            textAnchor="middle"
          >
            {formatViewTick(d.views)}
          </SvgText>
        ))}
      </Svg>

      <View style={styles.legendRow}>
        <LegendDot color={Colors.light.info} label="Lượt xem phát sinh" />
      </View>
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
