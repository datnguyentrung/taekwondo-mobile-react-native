import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { ChevronDown, Clock } from "reicon-react-native";

import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AppIcon } from "@/shared/ui/AppIcon";
import { InfiniteListFooter } from "@/shared/ui/InfiniteListFooter";
import { ThemedText } from "@/shared/ui/ThemedText";
import {
  AdminButton,
  AdminEmptyState,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors, activeEffect, effects, hexToRgba, radii } from "@/theme";
import { GrowthHistoryChart } from "../components/GrowthHistoryChart";
import {
  METRIC_OPTIONS,
  computeGrowthOverview,
  computeSnapshotDeltas,
  formatDeltaBadge,
  formatMetricNumber,
  formatPercentVi,
  groupSnapshotsByDate,
  type AnnotatedSnapshot,
  type DeltaDirection,
  type MetricKey,
} from "../domain/contentGrowthHistory";
import { useContentMetricHistoryInfinite } from "../queries/contentDetailQueries";

function directionColor(direction: DeltaDirection): string {
  if (direction === "up") return Colors.light.success;
  if (direction === "down") return Colors.light.error;
  return Colors.light.textSecondary;
}

function GrowthHistorySkeleton() {
  return (
    <View style={styles.content}>
      <View style={styles.skeletonTitle} />
      <View style={styles.skeletonCard} />
      <View style={styles.skeletonTitle} />
      <View style={styles.skeletonPillsRow}>
        {[0, 1, 2, 3].map((idx) => (
          <View key={idx} style={styles.skeletonPill} />
        ))}
      </View>
      <View style={[styles.skeletonCard, { height: 210 }]} />
      <View style={styles.skeletonTitle} />
      <View style={[styles.skeletonCard, { height: 110 }]} />
      <View style={[styles.skeletonCard, { height: 72 }]} />
    </View>
  );
}

export function ContentGrowthHistoryScreen({
  contentId,
}: {
  contentId: string;
}) {
  const [selectedMetric, setSelectedMetric] = useState<MetricKey>("viewCount");
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>({});

  const historyQuery = useContentMetricHistoryInfinite(contentId);
  const snapshotsDesc = historyQuery.items;

  const metricOption = useMemo(
    () =>
      METRIC_OPTIONS.find((opt) => opt.key === selectedMetric) ??
      METRIC_OPTIONS[0],
    [selectedMetric],
  );

  const overview = useMemo(
    () => computeGrowthOverview(snapshotsDesc, selectedMetric),
    [snapshotsDesc, selectedMetric],
  );

  const annotatedSnapshots = useMemo(
    () => computeSnapshotDeltas(snapshotsDesc),
    [snapshotsDesc],
  );

  const dateGroups = useMemo(
    () => groupSnapshotsByDate(annotatedSnapshots),
    [annotatedSnapshots],
  );

  const toggleExpand = (item: AnnotatedSnapshot) => {
    const key = item.snapshot.capturedAt;
    const currentlyExpanded = expandedKeys[key] ?? item.isLatest;
    setExpandedKeys((prev) => ({ ...prev, [key]: !currentlyExpanded }));
  };

  const isInitialLoading = historyQuery.isLoading && snapshotsDesc.length === 0;
  const isInitialError = historyQuery.isError && snapshotsDesc.length === 0;

  return (
    <StackScreenLayout
      title="Lịch sử tăng trưởng"
      refreshing={historyQuery.isRefetching}
      onRefresh={() => {
        void historyQuery.refetch();
      }}
      contentContainerStyle={styles.scrollContent}
    >
      {isInitialLoading ? (
        <GrowthHistorySkeleton />
      ) : isInitialError ? (
        <View style={styles.stateBox}>
          <AdminEmptyState message="Không tải được lịch sử tăng trưởng. Vui lòng thử lại." />
          <AdminButton
            label="Thử lại"
            onPress={() => {
              void historyQuery.refetch();
            }}
          />
        </View>
      ) : snapshotsDesc.length === 0 ? (
        <View style={styles.stateBox}>
          <AdminEmptyState message="Chưa có bản ghi đồng bộ chỉ số nào cho nội dung này." />
        </View>
      ) : (
        <View style={styles.content}>
          {/* 1. Tổng quan tăng trưởng */}
          <View style={styles.section}>
            <ThemedText type="title">Tổng quan tăng trưởng</ThemedText>
            {overview ? (
              <>
                <ThemedText type="caption" style={styles.muted}>
                  {overview.firstDateLabel} – {overview.lastDateLabel}
                </ThemedText>
                <View style={styles.card}>
                  <View style={styles.overviewTopRow}>
                    <View style={styles.overviewValueCol}>
                      <ThemedText type="caption" style={styles.muted}>
                        {metricOption.label} hiện tại
                      </ThemedText>
                      <ThemedText type="heading" style={styles.bigNumber}>
                        {formatMetricNumber(overview.currentValue)}
                      </ThemedText>
                    </View>
                    {overview.percentChange != null ? (
                      <View
                        style={[
                          styles.percentPill,
                          {
                            backgroundColor: hexToRgba(
                              directionColor(overview.direction),
                              0.12,
                            ),
                          },
                        ]}
                      >
                        <ThemedText
                          type="caption"
                          style={[
                            styles.percentText,
                            { color: directionColor(overview.direction) },
                          ]}
                        >
                          {formatPercentVi(overview.percentChange)}
                        </ThemedText>
                      </View>
                    ) : null}
                  </View>

                  {overview.absoluteDelta != null ? (
                    <View style={styles.overviewDeltaRow}>
                      <ThemedText
                        type="bodySmall"
                        style={[
                          styles.overviewDeltaValue,
                          { color: directionColor(overview.direction) },
                        ]}
                      >
                        {overview.direction === "up"
                          ? `↑ ${formatMetricNumber(overview.absoluteDelta)} ${metricOption.unit}`
                          : overview.direction === "down"
                            ? `↓ ${formatMetricNumber(Math.abs(overview.absoluteDelta))} ${metricOption.unit}`
                            : "Không đổi"}
                      </ThemedText>
                      <ThemedText type="caption" style={styles.muted}>
                        so với lần ghi nhận đầu tiên
                      </ThemedText>
                    </View>
                  ) : null}
                </View>
              </>
            ) : null}
          </View>

          {/* 2. Biểu đồ tăng trưởng */}
          <View style={styles.section}>
            <ThemedText type="title">Biểu đồ tăng trưởng</ThemedText>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.metricTabsRow}
            >
              {METRIC_OPTIONS.map((opt) => {
                const selected = opt.key === selectedMetric;
                return (
                  <Pressable
                    key={opt.key}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setSelectedMetric(opt.key)}
                    style={({ pressed }) => [
                      styles.metricTab,
                      selected ? styles.metricTabSelected : styles.metricTabDefault,
                      activeEffect(pressed, "pressedScale"),
                    ]}
                  >
                    <ThemedText
                      type="caption"
                      style={[
                        styles.metricTabLabel,
                        selected && styles.metricTabLabelSelected,
                      ]}
                    >
                      {opt.label}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </ScrollView>

            <GrowthHistoryChart
              snapshotsDesc={annotatedSnapshots}
              metricKey={selectedMetric}
              legendLabel={metricOption.legendLabel}
            />
          </View>

          {/* 3. Lịch sử đồng bộ */}
          <View style={styles.section}>
            <View style={styles.historyHeader}>
              <ThemedText type="title">Lịch sử đồng bộ</ThemedText>
              <ThemedText type="caption" style={styles.muted}>
                {historyQuery.totalElements} bản ghi
              </ThemedText>
            </View>

            {dateGroups.map((group) => (
              <View key={group.dateLabel} style={styles.dateGroup}>
                <ThemedText type="caption" style={styles.dateHeader}>
                  {group.dateLabel}
                </ThemedText>

                {group.items.map((item) => {
                  const expanded =
                    expandedKeys[item.snapshot.capturedAt] ?? item.isLatest;
                  const activeDelta = item.deltas[selectedMetric];
                  const activeValue = item.snapshot[selectedMetric];

                  return (
                    <View key={item.snapshot.capturedAt} style={styles.snapshotCard}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ expanded }}
                        onPress={() => toggleExpand(item)}
                        style={({ pressed }) => [
                          styles.snapshotHeader,
                          activeEffect(pressed, "pressedScale"),
                        ]}
                      >
                        <View style={styles.snapshotLeft}>
                          <View style={styles.clockBadge}>
                            <AppIcon
                              icon={<Clock />}
                              size={16}
                              color={Colors.light.textSecondary}
                            />
                          </View>
                          <View>
                            <ThemedText type="featureLabel">
                              {item.timeLabel}
                            </ThemedText>
                            <ThemedText type="caption" style={styles.muted}>
                              {item.isLatest ? "Mới nhất" : "Đã đồng bộ"}
                            </ThemedText>
                          </View>
                        </View>

                        <View style={styles.snapshotRight}>
                          {!expanded ? (
                            <ThemedText
                              type="featureLabel"
                              style={styles.collapsedValue}
                            >
                              {formatMetricNumber(activeValue)}
                            </ThemedText>
                          ) : null}

                          {!item.isFirst ? (
                            <ThemedText
                              type="caption"
                              style={[
                                styles.deltaLabel,
                                {
                                  color: directionColor(activeDelta.direction),
                                },
                              ]}
                            >
                              {formatDeltaBadge(activeDelta.delta)}
                            </ThemedText>
                          ) : null}

                          <View
                            style={
                              expanded
                                ? { transform: [{ rotate: "180deg" }] }
                                : undefined
                            }
                          >
                            <AppIcon
                              icon={<ChevronDown />}
                              size={18}
                              color={Colors.light.textSecondary}
                            />
                          </View>
                        </View>
                      </Pressable>

                      {expanded ? (
                        <View style={styles.expandedGrid}>
                          {METRIC_OPTIONS.map((opt) => {
                            const val = item.snapshot[opt.key];
                            const d = item.deltas[opt.key];
                            return (
                              <View key={opt.key} style={styles.expandedCell}>
                                <ThemedText
                                  type="caption"
                                  style={styles.expandedMetricName}
                                  numberOfLines={1}
                                >
                                  {opt.label}
                                </ThemedText>
                                <ThemedText
                                  type="featureLabel"
                                  style={styles.expandedMetricValue}
                                >
                                  {formatMetricNumber(val)}
                                </ThemedText>
                                <ThemedText
                                  type="caption"
                                  style={[
                                    styles.expandedMetricDelta,
                                    {
                                      color: item.isFirst
                                        ? Colors.light.textSecondary
                                        : directionColor(d.direction),
                                    },
                                  ]}
                                >
                                  {item.isFirst
                                    ? "—"
                                    : formatDeltaBadge(d.delta, true)}
                                </ThemedText>
                              </View>
                            );
                          })}
                        </View>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            ))}

            {historyQuery.hasNextPage && !historyQuery.isFetchingNextPage ? (
              <AdminButton
                label="Tải thêm lịch sử"
                variant="secondary"
                onPress={() => {
                  void historyQuery.fetchNextPage();
                }}
              />
            ) : null}

            <InfiniteListFooter
              hasItems={snapshotsDesc.length > 0}
              isLoading={historyQuery.isFetchingNextPage}
              isError={historyQuery.isFetchNextPageError}
              onRetry={() => {
                void historyQuery.fetchNextPage();
              }}
            />
          </View>
        </View>
      )}
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  content: {
    gap: 20,
  },
  section: {
    gap: 10,
  },
  muted: {
    color: Colors.light.textSecondary,
  },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    padding: 16,
    gap: 10,
    ...effects.soft,
  },
  overviewTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  overviewValueCol: {
    gap: 2,
  },
  bigNumber: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: "700",
    color: Colors.light.text,
  },
  percentPill: {
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  percentText: {
    fontWeight: "700",
  },
  overviewDeltaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  overviewDeltaValue: {
    fontWeight: "600",
  },
  metricTabsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  metricTab: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.md,
    borderWidth: 1,
    minHeight: 36,
    justifyContent: "center",
  },
  metricTabSelected: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  metricTabDefault: {
    backgroundColor: Colors.light.surface,
    borderColor: Colors.light.divider,
  },
  metricTabLabel: {
    fontWeight: "600",
    color: Colors.light.text,
  },
  metricTabLabelSelected: {
    color: Colors.light.surface,
  },
  historyHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dateGroup: {
    gap: 8,
  },
  dateHeader: {
    color: Colors.light.textSecondary,
    fontWeight: "600",
    marginTop: 4,
  },
  snapshotCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
    ...effects.soft,
  },
  snapshotHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  snapshotLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  clockBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.light.background,
    alignItems: "center",
    justifyContent: "center",
  },
  snapshotRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  collapsedValue: {
    fontWeight: "700",
  },
  deltaLabel: {
    fontWeight: "600",
  },
  expandedGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: Colors.light.divider,
    paddingTop: 12,
    gap: 4,
  },
  expandedCell: {
    flex: 1,
    alignItems: "center",
    gap: 3,
  },
  expandedMetricName: {
    color: Colors.light.textSecondary,
    fontSize: 11,
  },
  expandedMetricValue: {
    fontWeight: "700",
  },
  expandedMetricDelta: {
    fontWeight: "600",
    fontSize: 11,
  },
  stateBox: {
    paddingVertical: 32,
    gap: 12,
    alignItems: "center",
  },
  skeletonTitle: {
    width: 160,
    height: 18,
    borderRadius: radii.sm,
    backgroundColor: Colors.light.divider,
  },
  skeletonCard: {
    height: 108,
    borderRadius: radii.lg,
    backgroundColor: Colors.light.surface,
    ...effects.soft,
  },
  skeletonPillsRow: {
    flexDirection: "row",
    gap: 8,
  },
  skeletonPill: {
    width: 76,
    height: 36,
    borderRadius: radii.md,
    backgroundColor: Colors.light.surface,
  },
});
