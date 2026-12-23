import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { CourseScheduleListSkeleton } from "../components/CourseSkeletons";

import {
  AnnouncementSelectionBar,
  PostUpdateSuggestionCard,
  buildPostUpdateSuggestion,
  capIds,
  courseScheduleTarget,
  diffFields,
  openAnnouncementComposer,
  useAnnouncementLimits,
  useAnnouncementSelection,
  useAnnouncementTargetAccess,
  usePostUpdateSuggestion,
} from "@/features/announcement";
import { Permission } from "@/features/authorization/domain/permissions";
import { useCan } from "@/features/authorization/hooks/useAccess";
import type {
  CourseScheduleLinkCreateRequest,
  CourseScheduleLinkResponse,
  CourseScheduleLinkUpdateRequest,
} from "@/features/course/api/course.dto";
import { CourseScheduleDetailWindow } from "@/features/course/components/CourseScheduleDetailWindow";
import {
  CourseScheduleLinkSheet,
  LinkedScheduleRow,
} from "@/features/course/components/CourseScheduleLinkSheet";
import {
  ScheduleRow,
  scheduleWeekdayLabel,
  sortCourseSchedules,
} from "@/features/course/components/CourseScheduleSection";
import {
  WeekdayCode,
  WeekdayCodeToLabel,
  WeekdayLabel,
  type Weekday,
} from "@/features/course/constants/schedule.constants";
import { mapCourseApiToView } from "@/features/course/domain/course.mappers";
import type { CourseScheduleView } from "@/features/course/domain/course.types";
import {
  useCourseDetail,
  useDeleteCourseSchedule,
  useUpdateCourseSchedule,
} from "@/features/course/queries/courseCatalogQueries";
import {
  useCourseLinkedSchedules,
  useCreateCourseScheduleLink,
  useDeleteCourseScheduleLink,
  useDeleteCourseScheduleLinks,
  useUpdateCourseScheduleLink,
} from "@/features/course/queries/courseScheduleLinkQueries";
import { getApiErrorMessage } from "@/infrastructure/http/httpError";
import { useScreenRefresh } from "@/infrastructure/query/useScreenRefresh";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { Accordion } from "@/shared/ui/Accordion";
import {
  AdminAddIconButton,
  AdminSearchField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { SurfaceCard } from "@/shared/ui/commerce/CommercePrimitives";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import {
  UnderlineTabs,
  type UnderlineTabItem,
} from "@/shared/ui/UnderlineTabs";
import { formatDateYMD } from "@/shared/utils/dateTime";
import { Colors, Spacing, effects, radii } from "@/theme";

import { groupCourseSchedulesByBranch } from "./CourseScheduleListScreen.logic";

const ANNOUNCEMENT_SOURCE = "course-schedule-list";

export function CourseScheduleListScreen({
  courseId,
  sessionType,
  notifyMode = false,
}: {
  courseId: string;
  sessionType?: CourseScheduleView["sessionType"];
  /** Opened from the course "Gửi thông báo" scope sheet: start in multi-select. */
  notifyMode?: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const canUpdate = useCan(Permission.COURSE_UPDATE);
  const canReadAssignments = useCan(Permission.COURSE_STAFF_ASSIGNMENT_READ);
  const canCreateAssignments = useCan(
    Permission.COURSE_STAFF_ASSIGNMENT_CREATE,
  );
  const canUpdateAssignments = useCan(
    Permission.COURSE_STAFF_ASSIGNMENT_UPDATE,
  );
  const canEndAssignments = useCan(Permission.COURSE_STAFF_ASSIGNMENT_DELETE);
  const canOpenEditor =
    canUpdate ||
    canReadAssignments ||
    canCreateAssignments ||
    canUpdateAssignments ||
    canEndAssignments;
  const query = useCourseDetail(courseId);
  const linkedQuery = useCourseLinkedSchedules(courseId);
  const createLink = useCreateCourseScheduleLink();
  const updateLink = useUpdateCourseScheduleLink();
  const deleteLink = useDeleteCourseScheduleLink();
  const deleteLinks = useDeleteCourseScheduleLinks();
  const update = useUpdateCourseSchedule();
  const remove = useDeleteCourseSchedule();
  const { refreshing, onRefresh } = useScreenRefresh([query, linkedQuery]);
  const deleteAbortRef = useRef<AbortController | null>(null);
  const closeSheetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [activeSessionType, setActiveSessionType] = useState<
    "REQUIRED" | "STANDARD"
  >(sessionType ?? "REQUIRED");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<CourseScheduleView>();
  const [isLinkCreateOpen, setIsLinkCreateOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<CourseScheduleLinkResponse>();
  const [isSelectingLinks, setIsSelectingLinks] = useState(false);
  const [selectedLinkIds, setSelectedLinkIds] = useState<string[]>([]);
  const [confirmDeleteLinksOpen, setConfirmDeleteLinksOpen] = useState(false);
  const [expandedLinkedWeekdays, setExpandedLinkedWeekdays] = useState<
    Record<string, boolean>
  >({});
  const course = useMemo(
    () => (query.data ? mapCourseApiToView(query.data) : undefined),
    [query.data],
  );
  const { suggestion, suggest, dismiss } = usePostUpdateSuggestion();
  const selection = useAnnouncementSelection();
  const { maxTargets } = useAnnouncementLimits();

  const [prevSessionType, setPrevSessionType] = useState(sessionType);
  if (prevSessionType !== sessionType) {
    setPrevSessionType(sessionType);
    if (sessionType) {
      setActiveSessionType(sessionType);
    }
  }

  useEffect(() => {
    const timeout = setTimeout(
      () => setSearch(searchInput.trim().toLocaleLowerCase("vi-VN")),
      250,
    );
    return () => clearTimeout(timeout);
  }, [searchInput]);

  useEffect(() => {
    return () => {
      if (closeSheetTimerRef.current) {
        clearTimeout(closeSheetTimerRef.current);
        closeSheetTimerRef.current = null;
      }
    };
  }, []);

  const allOwnSchedules = useMemo(
    () => sortCourseSchedules(course?.schedules ?? []),
    [course?.schedules],
  );
  const allLinkedSchedules = useMemo(
    () => linkedQuery.data ?? [],
    [linkedQuery.data],
  );
  const existingLinkedScheduleIds = useMemo(
    () =>
      new Set(
        allLinkedSchedules.map((item) => item.courseSchedule.courseScheduleId),
      ),
    [allLinkedSchedules],
  );
  const requiredCount = useMemo(
    () =>
      allOwnSchedules.filter((item) => item.sessionType === "REQUIRED").length +
      allLinkedSchedules.filter((item) => item.sessionType === "REQUIRED")
        .length,
    [allLinkedSchedules, allOwnSchedules],
  );
  const standardCount = useMemo(
    () =>
      allOwnSchedules.filter(
        (item) => (item.sessionType ?? "STANDARD") !== "REQUIRED",
      ).length +
      allLinkedSchedules.filter((item) => item.sessionType !== "REQUIRED")
        .length,
    [allLinkedSchedules, allOwnSchedules],
  );
  const tabItems = useMemo<UnderlineTabItem<"REQUIRED" | "STANDARD">[]>(
    () => [
      { value: "REQUIRED", label: "Bắt buộc", count: requiredCount },
      { value: "STANDARD", label: "Tiêu chuẩn", count: standardCount },
    ],
    [requiredCount, standardCount],
  );
  const schedules = useMemo(
    () =>
      allOwnSchedules.filter(
        (schedule) =>
          (schedule.sessionType ?? "STANDARD") === activeSessionType &&
          matchesSearch(schedule, search),
      ),
    [activeSessionType, allOwnSchedules, search],
  );
  const scheduleGroups = useMemo(
    () => groupCourseSchedulesByBranch(schedules),
    [schedules],
  );
  const visibleLinkedSchedules = useMemo(
    () =>
      allLinkedSchedules.filter(
        (item) =>
          item.sessionType === activeSessionType &&
          matchesLinkedSearch(item, search),
      ),
    [activeSessionType, allLinkedSchedules, search],
  );
  const linkedWeekdayGroups = useMemo(() => {
    const map = new Map<
      number,
      {
        key: string;
        order: number;
        label: string;
        items: CourseScheduleLinkResponse[];
      }
    >();
    for (const link of visibleLinkedSchedules) {
      const weekday = link.courseSchedule.weekday;
      const order =
        typeof weekday === "number"
          ? weekday
          : weekday
            ? (WeekdayCode[weekday as Weekday] ?? 99)
            : 99;
      const key = String(order);
      let group = map.get(order);
      if (!group) {
        const label =
          typeof weekday === "number"
            ? (WeekdayCodeToLabel[weekday] ?? `Thứ ${weekday}`)
            : weekday
              ? (WeekdayLabel[weekday as Weekday] ?? String(weekday))
              : "Lịch học";
        group = { key, order, label, items: [] };
        map.set(order, group);
      }
      group.items.push(link);
    }
    const groups = Array.from(map.values()).sort((a, b) => a.order - b.order);
    for (const group of groups) {
      group.items.sort((a, b) => {
        const timeCmp = (a.courseSchedule.startTime ?? "").localeCompare(
          b.courseSchedule.startTime ?? "",
        );
        if (timeCmp !== 0) return timeCmp;
        return (a.courseSchedule.branch?.name ?? "").localeCompare(
          b.courseSchedule.branch?.name ?? "",
          "vi",
        );
      });
    }
    return groups;
  }, [visibleLinkedSchedules]);

  // ONE batched validate for the schedules of this course (bounded by the
  // server's maxTargets); rows past the bound simply get no announce action.
  const validatedSchedules = useMemo(
    () =>
      capIds(
        sortCourseSchedules(course?.schedules ?? []).map(
          (item) => item.courseScheduleId,
        ),
        maxTargets,
      ),
    [course?.schedules, maxTargets],
  );
  const validateRefs = useMemo(
    () =>
      validatedSchedules.map((id) => ({
        type: "COURSE_SCHEDULE" as const,
        id,
      })),
    [validatedSchedules],
  );
  const announcementAccess = useAnnouncementTargetAccess(validateRefs);
  const allowedScheduleIds = useMemo(() => {
    const ids = new Set<string>();
    for (const [, item] of announcementAccess.byTarget) {
      if (item.allowed && item.canSend && item.id) ids.add(item.id);
    }
    return ids;
  }, [announcementAccess.byTarget]);
  const canAnnounceAny =
    announcementAccess.hasSendPermission && allowedScheduleIds.size > 0;
  const { selecting, setSelecting, clear: clearSelection, prune } = selection;

  useEffect(() => {
    if (notifyMode && canAnnounceAny) setSelecting(true);
    // Auto-enter once access is known; the user may cancel afterwards.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notifyMode, canAnnounceAny]);

  useEffect(() => {
    if (selecting) prune(allowedScheduleIds);
  }, [allowedScheduleIds, prune, selecting]);

  const announceTargetOf = (schedule: CourseScheduleView) =>
    courseScheduleTarget({
      courseScheduleId: schedule.courseScheduleId,
      courseName: course?.courseName,
      weekday: schedule.weekday,
      startTime: schedule.startTime,
      endTime: schedule.endTime,
      branchName: schedule.branchName,
    });

  const announceOne = (schedule: CourseScheduleView) =>
    openAnnouncementComposer({
      sourceScreen: ANNOUNCEMENT_SOURCE,
      mode: "CONTEXTUAL",
      initialTargets: [announceTargetOf(schedule)],
      lockTargets: true,
    });

  const toggleSelected = (schedule: CourseScheduleView) => {
    const result = selection.toggle(schedule.courseScheduleId, maxTargets);
    if (result.rejected) {
      toast.show({
        message: `Chỉ chọn tối đa ${maxTargets} lớp.`,
        variant: "error",
      });
    }
  };

  const announceSelected = () => {
    const chosen = (course?.schedules ?? []).filter((item) =>
      selection.ids.includes(item.courseScheduleId),
    );
    if (chosen.length === 0) return;
    openAnnouncementComposer({
      sourceScreen: ANNOUNCEMENT_SOURCE,
      mode: "CONTEXTUAL",
      initialTargets: chosen.map(announceTargetOf),
      lockTargets: true,
    });
    setSelecting(false);
  };

  const updateSchedule = async (
    target: CourseScheduleView,
    request: import("../api/course.dto").CourseScheduleUpdateRequest,
    message: string,
  ) => {
    try {
      await update.mutateAsync({
        courseId,
        courseScheduleId: target.courseScheduleId,
        request,
      });
      toast.show({ message, variant: "success" });
      suggest(
        buildPostUpdateSuggestion({
          sourceScreen: ANNOUNCEMENT_SOURCE,
          entityLabel: "lịch học",
          entityName: [scheduleWeekdayLabel(target), course?.courseName]
            .filter(Boolean)
            .join(" · "),
          target: announceTargetOf(target),
          changes: diffFields([
            {
              label: "Trạng thái",
              before:
                target.status === "ACTIVE" ? "Đang hoạt động" : "Tạm dừng",
              after:
                request.status === "ACTIVE" ? "Đang hoạt động" : "Tạm dừng",
            },
            {
              label: "Ngày bắt đầu",
              before: target.startDate,
              after: request.startDate,
            },
            {
              label: "Ngày kết thúc",
              before: target.endDate,
              after: request.endDate,
            },
          ]),
        }),
      );
    } catch (error) {
      toast.show({
        message: getApiErrorMessage(
          error,
          "Không thể cập nhật lịch học. Vui lòng thử lại.",
        ),
        variant: "error",
      });
    }
  };
  const handleOpenCreateSchedule = () => {
    if (closeSheetTimerRef.current) {
      clearTimeout(closeSheetTimerRef.current);
    }
    router.push(
      `/courses/${courseId}/schedules/create?sessionType=${activeSessionType}` as never,
    );
    closeSheetTimerRef.current = setTimeout(() => {
      closeSheetTimerRef.current = null;
      setIsLinkCreateOpen(false);
    }, 350);
  };
  const toggle = (target: CourseScheduleView) => {
    const nextStatus = target.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    const today = formatDateYMD(Date.now());
    if (
      !target.branchId ||
      !target.weekday ||
      !target.startTime ||
      !target.endTime
    )
      return;
    void updateSchedule(
      target,
      {
        branchId: target.branchId,
        weekday:
          target.weekday as import("@/features/course/constants/schedule.constants").Weekday,
        startTime: target.startTime.slice(0, 5),
        endTime: target.endTime.slice(0, 5),
        sessionType: target.sessionType ?? "STANDARD",
        startDate: target.startDate,
        endDate:
          nextStatus === "INACTIVE"
            ? (target.endDate ??
              (target.startDate > today ? target.startDate : today))
            : null,
        status: nextStatus,
      },
      nextStatus === "INACTIVE"
        ? "Đã tạm dừng lịch học"
        : "Đã kích hoạt lịch học",
    );
  };
  const removeSchedule = async (target: CourseScheduleView) => {
    const controller = new AbortController();
    deleteAbortRef.current = controller;
    try {
      await remove.mutateAsync({
        courseId,
        courseScheduleId: target.courseScheduleId,
        signal: controller.signal,
      });
      toast.show({ message: "Xóa lịch học thành công", variant: "success" });
      return true;
    } catch (error) {
      if ((error as { name?: string })?.name === "AbortError") return false;
      toast.show({
        message: getApiErrorMessage(
          error,
          "Không thể xóa lịch học. Vui lòng thử lại.",
        ),
        variant: "error",
      });
      return false;
    } finally {
      deleteAbortRef.current = null;
    }
  };

  const handleCreateLink = async (request: CourseScheduleLinkCreateRequest) => {
    try {
      await createLink.mutateAsync({ courseId, request });
      setIsLinkCreateOpen(false);
      toast.show({
        message:
          request.courseScheduleIds.length > 1
            ? `Đã gắn ${request.courseScheduleIds.length} lịch dùng chung từ khóa khác`
            : "Đã gắn lịch dùng chung từ khóa khác",
        variant: "success",
      });
    } catch (error) {
      toast.show({
        message: getApiErrorMessage(
          error,
          "Không thể gắn lịch học. Vui lòng thử lại.",
        ),
        variant: "error",
      });
    }
  };

  const handleUpdateLink = async (
    linkId: string,
    request: CourseScheduleLinkUpdateRequest,
  ) => {
    try {
      await updateLink.mutateAsync({ courseId, linkId, request });
      setEditingLink(undefined);
      toast.show({
        message: "Đã cập nhật lịch dùng chung",
        variant: "success",
      });
    } catch (error) {
      toast.show({
        message: getApiErrorMessage(
          error,
          "Không thể cập nhật lịch dùng chung.",
        ),
        variant: "error",
      });
    }
  };

  const handleDeleteLink = async (linkId: string) => {
    try {
      await deleteLink.mutateAsync({ courseId, linkId });
      setEditingLink(undefined);
      toast.show({ message: "Đã gỡ liên kết lịch học", variant: "success" });
    } catch (error) {
      toast.show({
        message: getApiErrorMessage(error, "Không thể gỡ liên kết lịch học."),
        variant: "error",
      });
    }
  };

  const exitLinkSelection = () => {
    setIsSelectingLinks(false);
    setSelectedLinkIds([]);
    setConfirmDeleteLinksOpen(false);
  };

  const toggleLinkSelected = (linkId: string) => {
    setSelectedLinkIds((prev) =>
      prev.includes(linkId)
        ? prev.filter((id) => id !== linkId)
        : [...prev, linkId],
    );
  };

  const handleLongPressLink = (linkId: string) => {
    if (!canUpdate) return;
    if (selecting) setSelecting(false);
    setIsSelectingLinks(true);
    setSelectedLinkIds((prev) =>
      prev.includes(linkId) ? prev : [...prev, linkId],
    );
  };

  const handleConfirmDeleteSelectedLinks = async () => {
    if (selectedLinkIds.length === 0) return;
    try {
      await deleteLinks.mutateAsync({
        courseId,
        request: { linkIds: selectedLinkIds },
      });
      const count = selectedLinkIds.length;
      exitLinkSelection();
      toast.show({
        message:
          count > 1
            ? `Đã gỡ ${count} lịch dùng chung`
            : "Đã gỡ liên kết lịch học",
        variant: "success",
      });
    } catch (error) {
      toast.show({
        message: getApiErrorMessage(
          error,
          "Không thể gỡ các lịch học đã chọn.",
        ),
        variant: "error",
      });
    }
  };

  return (
    <>
      <StackScreenLayout
        title="Danh sách lịch học"
        refreshing={refreshing}
        onRefresh={onRefresh}
        floatingContent={
          isSelectingLinks ? (
            <FloatingActionBar
              actions={[
                {
                  key: "cancel-link-delete",
                  label: "Hủy",
                  variant: "outline",
                  disabled: deleteLinks.isPending,
                  onPress: exitLinkSelection,
                },
                {
                  key: "confirm-link-delete",
                  label:
                    selectedLinkIds.length > 0
                      ? `Xóa (${selectedLinkIds.length})`
                      : "Xóa",
                  variant: "danger",
                  requiresNetwork: true,
                  loading: deleteLinks.isPending,
                  disabled:
                    selectedLinkIds.length === 0 || deleteLinks.isPending,
                  onPress: () => setConfirmDeleteLinksOpen(true),
                },
              ]}
            />
          ) : canAnnounceAny ? (
            <AnnouncementSelectionBar
              selecting={selecting}
              selectedCount={selection.ids.length}
              maxTargets={maxTargets}
              noun="lớp"
              startLabel="Chọn nhiều lớp để gửi"
              onStart={() => setSelecting(true)}
              onCancel={() => setSelecting(false)}
              onSend={announceSelected}
            />
          ) : undefined
        }
      >
        <View
          style={[
            styles.content,
            canAnnounceAny || isSelectingLinks ? styles.contentWithBar : null,
          ]}
        >
          <PostUpdateSuggestionCard
            suggestion={suggestion}
            onDismiss={dismiss}
          />
          <View style={styles.header}>
            <UnderlineTabs
              items={tabItems}
              value={activeSessionType}
              onChange={setActiveSessionType}
              testID="course-schedule-session-type-tabs"
            />
            <View style={styles.searchRow}>
              <View style={styles.searchField}>
                <AdminSearchField
                  value={searchInput}
                  onChangeText={setSearchInput}
                  placeholder="Tìm thứ, giờ, cơ sở, HLV..."
                />
              </View>
              {canUpdate ? (
                <AdminAddIconButton
                  accessibilityLabel={
                    activeSessionType === "REQUIRED"
                      ? "Thêm lịch học bắt buộc"
                      : "Thêm lịch học tiêu chuẩn"
                  }
                  onPress={() => setIsLinkCreateOpen(true)}
                />
              ) : null}
            </View>
          </View>

          {schedules.length > 0 ? (
            <View style={styles.groups}>
              {scheduleGroups.map((group) => (
                <View key={group.branchName} style={styles.group}>
                  <View style={styles.groupHeader}>
                    <ThemedText type="subtitle" style={styles.groupTitle}>
                      {group.branchName}
                    </ThemedText>
                    <View style={styles.countBadge}>
                      <ThemedText
                        type="bodySmall"
                        style={styles.countBadgeText}
                      >
                        {group.countLabel}
                      </ThemedText>
                    </View>
                  </View>
                  <SurfaceCard soft style={styles.list}>
                    {group.schedules.map((schedule, index) => (
                      <View key={schedule.courseScheduleId}>
                        <ScheduleRow
                          schedule={schedule}
                          showBranch={false}
                          showChevron={false}
                          onPress={() =>
                            selecting
                              ? toggleSelected(schedule)
                              : setSelected(schedule)
                          }
                          selection={
                            selecting
                              ? {
                                  selected: selection.ids.includes(
                                    schedule.courseScheduleId,
                                  ),
                                  disabled: !allowedScheduleIds.has(
                                    schedule.courseScheduleId,
                                  ),
                                }
                              : undefined
                          }
                          onAnnouncePress={
                            allowedScheduleIds.has(schedule.courseScheduleId)
                              ? () => announceOne(schedule)
                              : undefined
                          }
                        />
                        {index < group.schedules.length - 1 ? (
                          <View style={styles.separator} />
                        ) : null}
                      </View>
                    ))}
                  </SurfaceCard>
                </View>
              ))}
            </View>
          ) : query.isLoading ||
            query.isError ||
            linkedWeekdayGroups.length === 0 ? (
            <View style={styles.state}>
              {query.isLoading ? (
                <CourseScheduleListSkeleton />
              ) : query.isError ? (
                <ThemedText type="bodySmall" style={styles.emptyText}>
                  Không thể tải danh sách lịch học.
                </ThemedText>
              ) : (
                <ThemedText type="bodySmall" style={styles.emptyText}>
                  {search
                    ? "Không tìm thấy lịch học phù hợp."
                    : "Chưa có lịch học."}
                </ThemedText>
              )}
            </View>
          ) : null}

          {linkedWeekdayGroups.length > 0 ? (
            <View style={styles.group}>
              <View style={styles.groupHeader}>
                <ThemedText type="subtitle" style={styles.groupTitle}>
                  Lịch học liên kết
                </ThemedText>
                <View style={styles.countBadge}>
                  <ThemedText type="bodySmall" style={styles.countBadgeText}>
                    {visibleLinkedSchedules.length} lịch
                  </ThemedText>
                </View>
              </View>
              <View style={styles.linkedAccordions}>
                {linkedWeekdayGroups.map((group) => (
                  <Accordion
                    key={group.key}
                    title={group.label}
                    bodyStyle={styles.accordionBodyFlush}
                    expanded={
                      Boolean(search) ||
                      Boolean(expandedLinkedWeekdays[group.key])
                    }
                    onToggle={() =>
                      setExpandedLinkedWeekdays((prev) => ({
                        ...prev,
                        [group.key]: !prev[group.key],
                      }))
                    }
                    rightAccessory={
                      <View style={styles.accordionCountBadge}>
                        <ThemedText
                          type="caption"
                          style={styles.accordionCountText}
                        >
                          {group.items.length}
                        </ThemedText>
                      </View>
                    }
                  >
                    <View style={styles.accordionList}>
                      {group.items.map((link, index) => (
                        <View key={link.courseScheduleLinkId}>
                          <LinkedScheduleRow
                            link={link}
                            selection={
                              isSelectingLinks
                                ? {
                                    selected: selectedLinkIds.includes(
                                      link.courseScheduleLinkId,
                                    ),
                                  }
                                : undefined
                            }
                            onLongPress={
                              canUpdate
                                ? () =>
                                    handleLongPressLink(
                                      link.courseScheduleLinkId,
                                    )
                                : undefined
                            }
                            onPress={() => {
                              if (isSelectingLinks) {
                                toggleLinkSelected(link.courseScheduleLinkId);
                                return;
                              }
                              if (canUpdate) setEditingLink(link);
                            }}
                          />
                          {index < group.items.length - 1 ? (
                            <View style={styles.accordionDivider} />
                          ) : null}
                        </View>
                      ))}
                    </View>
                  </Accordion>
                ))}
              </View>
            </View>
          ) : null}
        </View>
      </StackScreenLayout>
      <CourseScheduleDetailWindow
        schedule={selected}
        onClose={() => setSelected(undefined)}
        onEdit={
          canOpenEditor
            ? (schedule) => {
                setSelected(undefined);
                router.push(
                  `/courses/${courseId}/schedules/${schedule.courseScheduleId}/edit` as never,
                );
              }
            : undefined
        }
        onToggleStatus={canUpdate ? toggle : undefined}
        onDelete={canUpdate ? removeSchedule : undefined}
        onCancelDelete={() => deleteAbortRef.current?.abort()}
        deleting={remove.isPending}
        actionPending={update.isPending}
      />
      <CourseScheduleLinkSheet
        visible={isLinkCreateOpen || Boolean(editingLink)}
        mode={editingLink ? "edit" : "create"}
        courseId={courseId}
        existingLinkedScheduleIds={existingLinkedScheduleIds}
        editingLink={editingLink}
        fixedSessionType={editingLink ? undefined : activeSessionType}
        onCreateNew={editingLink ? undefined : handleOpenCreateSchedule}
        submitting={createLink.isPending || updateLink.isPending}
        deleting={deleteLink.isPending}
        onClose={() => {
          if (
            createLink.isPending ||
            updateLink.isPending ||
            deleteLink.isPending
          )
            return;
          if (closeSheetTimerRef.current) {
            clearTimeout(closeSheetTimerRef.current);
            closeSheetTimerRef.current = null;
          }
          setIsLinkCreateOpen(false);
          setEditingLink(undefined);
        }}
        onCreate={(request) => void handleCreateLink(request)}
        onUpdate={(linkId, request) => void handleUpdateLink(linkId, request)}
        onDelete={(linkId) => void handleDeleteLink(linkId)}
      />
      <ConfirmationDialog
        visible={confirmDeleteLinksOpen}
        title="Gỡ liên kết lịch học?"
        description={`Bạn có chắc chắn muốn gỡ ${selectedLinkIds.length} lịch dùng chung đã chọn khỏi khóa học này không? Lịch học gốc ở khóa nguồn vẫn được giữ nguyên.`}
        confirmLabel="Xóa"
        cancelLabel="Hủy"
        confirmVariant="danger"
        pending={deleteLinks.isPending}
        requiresNetwork
        onCancel={() => setConfirmDeleteLinksOpen(false)}
        onConfirm={() => void handleConfirmDeleteSelectedLinks()}
      />
    </>
  );
}

function matchesLinkedSearch(link: CourseScheduleLinkResponse, search: string) {
  if (!search) return true;
  const s = link.courseSchedule;
  const terms = [
    s.course?.name,
    s.weekday ? String(s.weekday) : "",
    s.startTime,
    s.endTime,
    s.branch?.name,
    link.sessionType === "REQUIRED"
      ? "bắt buộc required"
      : "tiêu chuẩn standard",
  ];
  return terms
    .filter(Boolean)
    .join(" ")
    .toLocaleLowerCase("vi-VN")
    .includes(search);
}

function matchesSearch(schedule: CourseScheduleView, search: string) {
  if (!search) return true;
  const terms = [
    scheduleWeekdayLabel(schedule),
    schedule.startTime,
    schedule.endTime,
    schedule.branchName,
    schedule.status === "ACTIVE"
      ? "đang hoạt động active"
      : "đã tạm dừng inactive",
    schedule.startDate,
    schedule.endDate,
    ...schedule.staffAssignments.map((item) => item.fullName),
  ];
  return terms
    .filter(Boolean)
    .join(" ")
    .toLocaleLowerCase("vi-VN")
    .includes(search);
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.four,
    gap: 16,
  },
  contentWithBar: { paddingBottom: 140 },
  header: { paddingBottom: Spacing.two, gap: Spacing.three },
  searchRow: { flexDirection: "row", alignItems: "center", gap: Spacing.three },
  searchField: { flex: 1, minWidth: 0 },
  addButton: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.md,
    backgroundColor: Colors.light.primary,
    borderCurve: "continuous",
  },
  pressed: effects.pressed,
  groups: { gap: Spacing.four },
  group: { gap: Spacing.two },
  groupHeader: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.two,
  },
  groupTitle: { flex: 1, minWidth: 0, color: Colors.light.text },
  countBadge: {
    borderRadius: radii.pill,
    paddingHorizontal: Spacing.two,
    paddingVertical: 6,
    backgroundColor: Colors.light.primarySoft,
  },
  countBadgeText: { color: Colors.light.primary, fontWeight: "700" },
  list: {
    padding: 0,
    paddingHorizontal: Spacing.three,
    overflow: "hidden",
  },
  linkedAccordions: { gap: Spacing.two },
  accordionCountBadge: {
    minWidth: 26,
    height: 24,
    paddingHorizontal: 8,
    borderRadius: radii.pill,
    backgroundColor: Colors.light.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  accordionCountText: {
    color: Colors.light.primary,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  accordionBodyFlush: {
    paddingHorizontal: 0,
    paddingVertical: 0,
    gap: 0,
  },
  accordionList: {},
  accordionDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
  },
  state: { paddingVertical: 48, alignItems: "center" },
  emptyText: { color: Colors.light.textSecondary, textAlign: "center" },
});
