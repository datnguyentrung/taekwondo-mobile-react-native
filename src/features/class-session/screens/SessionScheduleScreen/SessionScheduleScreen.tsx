import {
  classSessionTarget,
  useAnnouncementAction,
} from "@/features/announcement";
import {
  selectCurrentPersonId,
  useAuthStore,
} from "@/features/authentication/store/auth.store";
import { Permission, useCan, usePermissions } from "@/features/authorization";
import { formatLeaveDeadlineMessage } from "@/features/leave-request/domain/leaveDeadline";
import { useIsReadOnly } from "@/infrastructure/query/connectivity";
import { useToast } from "@/shared/ui/Toast";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SessionScheduleSkeleton } from "../../components/ClassSessionSkeletons";
import { getSessionDetailAccess } from "../../domain/sessionDetailAccess";

import { useScreenRefresh } from "@/infrastructure/query/useScreenRefresh";

import { asHref } from "@/features/student-commerce/utils/studentCommerceUtils";
import BottomTabScreenLayout, {
  BOTTOM_TAB_SPACE,
} from "@/routes/navigation/layouts/BottomTabScreenLayout";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors } from "@/theme";
import { Plus } from "reicon-react-native";
import type { ClassSessionCalendarResponse } from "../../api/class-session.dto";
import { ExpandableCalendarStrip } from "../../components/ExpandableCalendarStrip";
import { SessionCalendarCard } from "../../components/SessionCalendarCard";
import { SessionDetailSheet } from "../../components/SessionDetailSheet";
import {
  formatToDateString,
  formatVietnameseDayHeader,
  getDaysOfMonth,
  parseDateString,
} from "../../domain/calendarDate";
import { useClassSessionCalendarQuery } from "../../hooks/useClassSessionCalendarQuery";

export default function SessionScheduleScreen() {
  const router = useRouter();
  const toast = useToast();
  const activePersonId = useAuthStore(selectCurrentPersonId);
  const permissions = usePermissions();
  const isReadOnly = useIsReadOnly();
  const canCreateSession = useCan(Permission.CLASS_SESSION_CREATE);
  const insets = useSafeAreaInsets();
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    formatToDateString(new Date()),
  );
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [selectedSessionDetail, setSelectedSessionDetail] =
    useState<ClassSessionCalendarResponse | null>(null);

  // Access is checked only for the session whose sheet is open (one batched
  // validate call per opened session, never per calendar card).
  const announcementTargets = useMemo(
    () =>
      selectedSessionDetail
        ? [
            classSessionTarget({
              classSessionId: selectedSessionDetail.classSessionId,
              courseName: selectedSessionDetail.courseName,
              sessionDate: selectedSessionDetail.sessionDate,
              startTime: selectedSessionDetail.startTime,
              endTime: selectedSessionDetail.endTime,
            }),
          ]
        : [],
    [selectedSessionDetail],
  );
  const announce = useAnnouncementAction({
    sourceScreen: "session-schedule",
    targets: announcementTargets,
    enabled: announcementTargets.length > 0,
  });

  const scrollViewRef = useRef<ScrollViewInstance>(null);
  const datePositions = useRef<Record<string, number>>({});

  const selectedDateObj = useMemo(
    () => parseDateString(selectedDate),
    [selectedDate],
  );
  const selectedYear = selectedDateObj.getFullYear();
  const selectedMonth = selectedDateObj.getMonth();

  // Always query the full month grid (up to 42 days) so expanding/collapsing
  // the calendar strip does not trigger extra API calls.
  const queryRange = useMemo(() => {
    const monthDays = getDaysOfMonth(selectedYear, selectedMonth);
    const fromDate = monthDays[0].dateString;
    const toDate = monthDays[monthDays.length - 1].dateString;
    return { fromDate, toDate };
  }, [selectedYear, selectedMonth]);

  const calendarQuery = useClassSessionCalendarQuery(queryRange);
  useFocusEffect(
    useCallback(() => {
      void calendarQuery.refetch();
    }, [calendarQuery.refetch]),
  );
  const { data: calendarSessions, isLoading, error } = calendarQuery;

  const { refreshing, onRefresh } = useScreenRefresh(calendarQuery);

  // Create session count map for calendar dots
  const sessionCountMap = useMemo(() => {
    const map: Record<string, number> = {};
    if (!calendarSessions) return map;
    for (const session of calendarSessions) {
      map[session.sessionDate] = (map[session.sessionDate] || 0) + 1;
    }
    return map;
  }, [calendarSessions]);

  // Group sessions to display
  const groupedSessions = useMemo(() => {
    if (!calendarSessions) return [];

    // Group all returned sessions by date
    const groups: {
      dateString: string;
      sessions: ClassSessionCalendarResponse[];
    }[] = [];
    const dateMap = new Map<string, ClassSessionCalendarResponse[]>();

    for (const session of calendarSessions) {
      if (!dateMap.has(session.sessionDate)) {
        dateMap.set(session.sessionDate, []);
      }
      dateMap.get(session.sessionDate)!.push(session);
    }

    // Sort dates chronologically
    const sortedDates = Array.from(dateMap.keys()).sort();

    for (const dateStr of sortedDates) {
      groups.push({
        dateString: dateStr,
        sessions: dateMap.get(dateStr)!,
      });
    }

    return groups;
  }, [calendarSessions]);

  const initialScrolledRef = useRef(false);

  const findTargetScrollY = (targetDate: string): number | undefined => {
    if (datePositions.current[targetDate] !== undefined) {
      return datePositions.current[targetDate];
    }
    // Fallback to the closest date >= targetDate, or the latest past date
    const recordedDates = Object.keys(datePositions.current).sort();
    if (recordedDates.length === 0) return undefined;

    const upcomingDate = recordedDates.find((d) => d >= targetDate);
    if (upcomingDate && datePositions.current[upcomingDate] !== undefined) {
      return datePositions.current[upcomingDate];
    }
    const lastDate = recordedDates[recordedDates.length - 1];
    return datePositions.current[lastDate];
  };

  const scrollToDate = (dateStr: string, animated = true) => {
    const yOffset = findTargetScrollY(dateStr);
    if (yOffset !== undefined && scrollViewRef.current) {
      scrollViewRef.current.scrollTo({
        y: Math.max(0, yOffset - 10),
        animated,
      });
    }
  };

  const handleSelectDate = (dateStr: string) => {
    setSelectedDate(dateStr);
    scrollToDate(dateStr);
  };

  useEffect(() => {
    initialScrolledRef.current = false;
    datePositions.current = {};
  }, [queryRange]);

  useEffect(() => {
    if (selectedDate && datePositions.current[selectedDate] !== undefined) {
      scrollToDate(selectedDate);
    }
  }, [selectedDate]);

  const sheetAccess = useMemo(
    () =>
      getSessionDetailAccess(
        permissions,
        selectedSessionDetail?.capabilities,
        selectedSessionDetail?.status,
      ),
    [permissions, selectedSessionDetail],
  );
  const canNotifySelectedSession =
    selectedSessionDetail?.capabilities?.canNotify ?? announce.canSend;

  return (
    <>
      <BottomTabScreenLayout
        title="Thời khóa biểu"
        activeTab="schedule"
        contentContainerStyle={styles.layoutContent}
        scrollEnabled={false}
        rightActions={
          canCreateSession
            ? [
                {
                  icon: <Plus />,
                  label: "Tạo buổi tập",
                  onPress: () => router.push(asHref("/class-sessions/create")),
                },
              ]
            : []
        }
      >
        <View style={styles.fixedHeader}>
          <ExpandableCalendarStrip
            selectedDate={selectedDate}
            onSelectDate={handleSelectDate}
            isExpanded={isExpanded}
            onToggleExpanded={setIsExpanded}
            sessionCountMap={sessionCountMap}
          />
        </View>

        <ScrollView
          ref={scrollViewRef}
          style={styles.scrollList}
          alwaysBounceVertical
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: BOTTOM_TAB_SPACE + Math.max(insets.bottom, 10) },
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[Colors.light.primary]}
              tintColor={Colors.light.primary}
            />
          }
          onContentSizeChange={() => {
            if (
              !initialScrolledRef.current &&
              Object.keys(datePositions.current).length > 0
            ) {
              scrollToDate(selectedDate, true);
              initialScrolledRef.current = true;
            }
          }}
        >
          {isLoading ? (
            <View style={styles.centerContainer}>
              <SessionScheduleSkeleton />
            </View>
          ) : error ? (
            <View style={styles.centerContainer}>
              <ThemedText style={styles.errorText}>
                Không thể tải lịch học. Vui lòng thử lại sau.
              </ThemedText>
            </View>
          ) : groupedSessions.length === 0 ? (
            <View style={styles.emptyContainer}>
              <ThemedText style={styles.emptyDayHeader}>
                {formatVietnameseDayHeader(selectedDate)}
              </ThemedText>
              <ThemedText style={styles.emptyText}>
                Không có buổi học nào trong khoảng thời gian này.
              </ThemedText>
            </View>
          ) : (
            <View style={styles.list}>
              {groupedSessions.map((group) => (
                <View
                  key={group.dateString}
                  style={styles.dateGroup}
                  onLayout={(event) => {
                    datePositions.current[group.dateString] =
                      event.nativeEvent.layout.y;
                    if (!initialScrolledRef.current) {
                      requestAnimationFrame(() => {
                        scrollToDate(selectedDate, true);
                      });
                    }
                  }}
                >
                  <ThemedText style={styles.dayHeader}>
                    {formatVietnameseDayHeader(group.dateString)}
                  </ThemedText>
                  <View style={styles.sessionCards}>
                    {group.sessions.map((session) => (
                      <SessionCalendarCard
                        key={session.classSessionId}
                        session={session}
                        onPress={() => setSelectedSessionDetail(session)}
                      />
                    ))}
                  </View>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </BottomTabScreenLayout>

      <SessionDetailSheet
        canEvaluate={sheetAccess.canEvaluate}
        canRequestLeave={sheetAccess.canRequestLeave}
        isReadOnly={isReadOnly}
        onExpiredLeavePress={(session) =>
          toast.show({
            message: formatLeaveDeadlineMessage(session.sessionDate),
            variant: "warning",
          })
        }
        onRequestLeave={(session) => {
          if (
            session.participationStatus === "EXCUSED" ||
            session.participationStatus === "CANCELLED" ||
            session.participationSource === "MAKEUP"
          )
            return;
          const query = new URLSearchParams({
            classSessionId: session.classSessionId,
            courseName: session.courseName ?? "",
            sessionDate: session.sessionDate,
            startTime: session.startTime,
            endTime: session.endTime,
            locationName: "Sân tập Taekwondo Văn Quán",
            ...(activePersonId ? { personId: activePersonId } : {}),
          });
          router.push(
            asHref(`/account/leave-requests/new?${query.toString()}`),
          );
        }}
        session={selectedSessionDetail}
        visible={!!selectedSessionDetail}
        onClose={() => setSelectedSessionDetail(null)}
        canNotify={canNotifySelectedSession}
        onNotify={(session) => {
          if (!session.courseId) return;
          const params = new URLSearchParams({
            targetType: "COURSE",
            targetId: session.courseId,
            title: `Thông báo ${session.courseName ?? "khóa học"}`,
          });
          router.push(asHref(`/announcements/history?${params.toString()}`));
        }}
        onEvaluate={(session) =>
          router.push(
            asHref(`/class-sessions/${session.classSessionId}/attendance`),
          )
        }
        onViewCourseDetail={(session) => {
          router.push(asHref(`/class-sessions/${session.classSessionId}`));
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  layoutContent: {
    paddingTop: 0,
    paddingHorizontal: 0,
  },
  fixedHeader: {
    zIndex: 10,
  },
  scrollList: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  list: {
    gap: 20,
  },
  dateGroup: {
    gap: 10,
  },
  dayHeader: {
    fontSize: 18,
    fontWeight: "700",
    color: "#000000",
    marginBottom: 2,
  },
  sessionCards: {
    gap: 10,
  },
  centerContainer: {
    paddingVertical: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  errorText: {
    color: Colors.light.error,
    textAlign: "center",
  },
  emptyContainer: {
    paddingVertical: 20,
    gap: 12,
  },
  emptyDayHeader: {
    fontSize: 17,
    fontWeight: "700",
    color: Colors.light.text,
  },
  emptyText: {
    color: Colors.light.textSecondary,
    fontSize: 14,
  },
});
