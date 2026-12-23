import { useEffect, useMemo, useRef, useState } from "react";
import { CourseScheduleListSkeleton } from "../components/CourseSkeletons";
import { Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Link } from "reicon-react-native";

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
  CourseScheduleUpsertRequest,
} from "@/features/course/api/course.dto";
import { CourseScheduleDetailWindow } from "@/features/course/components/CourseScheduleDetailWindow";
import { CourseScheduleFormSheet } from "@/features/course/components/CourseScheduleFormSheet";
import {
  CourseScheduleLinkSheet,
  LinkedScheduleRow,
} from "@/features/course/components/CourseScheduleLinkSheet";
import { ScheduleRow, scheduleWeekdayLabel, sortCourseSchedules } from "@/features/course/components/CourseScheduleSection";
import { mapCourseApiToView } from "@/features/course/domain/course.mappers";
import type { CourseScheduleView } from "@/features/course/domain/course.types";
import { useAddCourseSchedule, useCourseDetail, useDeleteCourseSchedule, useUpdateCourseSchedule } from "@/features/course/queries/courseCatalogQueries";
import {
  useCourseLinkedSchedules,
  useCreateCourseScheduleLink,
  useDeleteCourseScheduleLink,
  useUpdateCourseScheduleLink,
} from "@/features/course/queries/courseScheduleLinkQueries";
import { getApiErrorMessage } from "@/infrastructure/http/httpError";
import { useScreenRefresh } from "@/infrastructure/query/useScreenRefresh";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import {
  AdminAddIconButton,
  AdminSearchField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { AppIcon } from "@/shared/ui/AppIcon";
import { formatDateYMD } from "@/shared/utils/dateTime";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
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
  const canCreateAssignments = useCan(Permission.COURSE_STAFF_ASSIGNMENT_CREATE);
  const canUpdateAssignments = useCan(Permission.COURSE_STAFF_ASSIGNMENT_UPDATE);
  const canEndAssignments = useCan(Permission.COURSE_STAFF_ASSIGNMENT_DELETE);
  const canOpenEditor = canUpdate || canReadAssignments || canCreateAssignments || canUpdateAssignments || canEndAssignments;
  const query = useCourseDetail(courseId);
  const linkedQuery = useCourseLinkedSchedules(courseId);
  const createLink = useCreateCourseScheduleLink();
  const updateLink = useUpdateCourseScheduleLink();
  const deleteLink = useDeleteCourseScheduleLink();
  const update = useUpdateCourseSchedule();
  const addSchedule = useAddCourseSchedule();
  const remove = useDeleteCourseSchedule();
  const { refreshing, onRefresh } = useScreenRefresh([query, linkedQuery]);
  const deleteAbortRef = useRef<AbortController | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<CourseScheduleView>();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isLinkCreateOpen, setIsLinkCreateOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<CourseScheduleLinkResponse>();
  const course = useMemo(() => query.data ? mapCourseApiToView(query.data) : undefined, [query.data]);
  const { suggestion, suggest, dismiss } = usePostUpdateSuggestion();
  const selection = useAnnouncementSelection();
  const { maxTargets } = useAnnouncementLimits();

  useEffect(() => {
    const timeout = setTimeout(() => setSearch(searchInput.trim().toLocaleLowerCase("vi-VN")), 250);
    return () => clearTimeout(timeout);
  }, [searchInput]);

  const schedules = useMemo(
    () =>
      sortCourseSchedules(course?.schedules ?? []).filter(
        (schedule) =>
          (!sessionType || (schedule.sessionType ?? "STANDARD") === sessionType) &&
          matchesSearch(schedule, search),
      ),
    [course?.schedules, search, sessionType],
  );
  const scheduleGroups = useMemo(() => groupCourseSchedulesByBranch(schedules), [schedules]);
  const allLinkedSchedules = useMemo(() => linkedQuery.data ?? [], [linkedQuery.data]);
  const existingLinkedScheduleIds = useMemo(
    () => new Set(allLinkedSchedules.map((item) => item.courseSchedule.courseScheduleId)),
    [allLinkedSchedules],
  );
  const visibleLinkedSchedules = useMemo(
    () =>
      allLinkedSchedules.filter(
        (item) =>
          (!sessionType || item.sessionType === sessionType) &&
          matchesLinkedSearch(item, search),
      ),
    [allLinkedSchedules, search, sessionType],
  );

  // ONE batched validate for the schedules of this course (bounded by the
  // server's maxTargets); rows past the bound simply get no announce action.
  const validatedSchedules = useMemo(
    () => capIds(
      sortCourseSchedules(course?.schedules ?? []).map((item) => item.courseScheduleId),
      maxTargets,
    ),
    [course?.schedules, maxTargets],
  );
  const validateRefs = useMemo(
    () => validatedSchedules.map((id) => ({ type: "COURSE_SCHEDULE" as const, id })),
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
  const canAnnounceAny = announcementAccess.hasSendPermission && allowedScheduleIds.size > 0;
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
      toast.show({ message: `Chỉ chọn tối đa ${maxTargets} lớp.`, variant: "error" });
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

  const updateSchedule = async (target: CourseScheduleView, request: import("../api/course.dto").CourseScheduleUpdateRequest, message: string) => {
    try {
      await update.mutateAsync({ courseId, courseScheduleId: target.courseScheduleId, request });
      toast.show({ message, variant: "success" });
      suggest(
        buildPostUpdateSuggestion({
          sourceScreen: ANNOUNCEMENT_SOURCE,
          entityLabel: "lịch học",
          entityName: [scheduleWeekdayLabel(target), course?.courseName].filter(Boolean).join(" · "),
          target: announceTargetOf(target),
          changes: diffFields([
            { label: "Trạng thái", before: target.status === "ACTIVE" ? "Đang hoạt động" : "Tạm dừng", after: request.status === "ACTIVE" ? "Đang hoạt động" : "Tạm dừng" },
            { label: "Ngày bắt đầu", before: target.startDate, after: request.startDate },
            { label: "Ngày kết thúc", before: target.endDate, after: request.endDate },
          ]),
        }),
      );
    } catch (error) {
      toast.show({ message: getApiErrorMessage(error, "Không thể cập nhật lịch học. Vui lòng thử lại."), variant: "error" });
    }
  };
  const createSchedule = async (request: CourseScheduleUpsertRequest) => {
    try {
      await addSchedule.mutateAsync({ courseId, request });
      setIsCreateOpen(false);
      toast.show({ message: "Tạo lịch học thành công", variant: "success" });
    } catch (error) {
      toast.show({ message: getApiErrorMessage(error, "Không thể tạo lịch học. Vui lòng thử lại."), variant: "error" });
    }
  };
  const toggle = (target: CourseScheduleView) => {
    const nextStatus = target.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    const today = formatDateYMD(Date.now());
    if (!target.branchId || !target.weekday || !target.startTime || !target.endTime) return;
    void updateSchedule(target, {
      branchId: target.branchId,
      weekday: target.weekday as import("@/features/course/constants/schedule.constants").Weekday,
      startTime: target.startTime.slice(0, 5),
      endTime: target.endTime.slice(0, 5),
      sessionType: target.sessionType ?? "STANDARD",
      startDate: target.startDate,
      endDate: nextStatus === "INACTIVE" ? target.endDate ?? (target.startDate > today ? target.startDate : today) : null,
      status: nextStatus,
    }, nextStatus === "INACTIVE" ? "Đã tạm dừng lịch học" : "Đã kích hoạt lịch học");
  };
  const removeSchedule = async (target: CourseScheduleView) => {
    const controller = new AbortController();
    deleteAbortRef.current = controller;
    try {
      await remove.mutateAsync({ courseId, courseScheduleId: target.courseScheduleId, signal: controller.signal });
      toast.show({ message: "Xóa lịch học thành công", variant: "success" });
      return true;
    } catch (error) {
      if ((error as { name?: string })?.name === "AbortError") return false;
      toast.show({ message: getApiErrorMessage(error, "Không thể xóa lịch học. Vui lòng thử lại."), variant: "error" });
      return false;
    } finally { deleteAbortRef.current = null; }
  };

  const handleCreateLink = async (request: CourseScheduleLinkCreateRequest) => {
    try {
      await createLink.mutateAsync({ courseId, request });
      setIsLinkCreateOpen(false);
      toast.show({ message: "Đã gắn lịch dùng chung từ khóa khác", variant: "success" });
    } catch (error) {
      toast.show({ message: getApiErrorMessage(error, "Không thể gắn lịch học. Vui lòng thử lại."), variant: "error" });
    }
  };

  const handleUpdateLink = async (linkId: string, request: CourseScheduleLinkUpdateRequest) => {
    try {
      await updateLink.mutateAsync({ courseId, linkId, request });
      setEditingLink(undefined);
      toast.show({ message: "Đã cập nhật lịch dùng chung", variant: "success" });
    } catch (error) {
      toast.show({ message: getApiErrorMessage(error, "Không thể cập nhật lịch dùng chung."), variant: "error" });
    }
  };

  const handleDeleteLink = async (linkId: string) => {
    try {
      await deleteLink.mutateAsync({ courseId, linkId });
      setEditingLink(undefined);
      toast.show({ message: "Đã gỡ liên kết lịch học", variant: "success" });
    } catch (error) {
      toast.show({ message: getApiErrorMessage(error, "Không thể gỡ liên kết lịch học."), variant: "error" });
    }
  };

  return <>
    <StackScreenLayout
      title="Danh sách lịch học"
      refreshing={refreshing}
      onRefresh={onRefresh}
      floatingContent={
        canAnnounceAny ? (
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
      <View style={[styles.content, canAnnounceAny ? styles.contentWithBar : null]}>
        <PostUpdateSuggestionCard suggestion={suggestion} onDismiss={dismiss} />
        <View style={styles.header}>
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
                accessibilityLabel="Thêm lịch học"
                onPress={() => setIsCreateOpen(true)}
              />
            ) : null}
          </View>
          {canUpdate ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Gắn lịch từ khóa khác"
              onPress={() => setIsLinkCreateOpen(true)}
              style={({ pressed }) => [
                styles.linkTriggerButton,
                pressed ? styles.pressed : null,
              ]}
            >
              <AppIcon icon={<Link />} size={16} color={Colors.light.primary} />
              <ThemedText type="bodySmall" style={styles.linkTriggerText}>
                Gắn lịch từ khóa khác (bắt buộc / tiêu chuẩn)
              </ThemedText>
            </Pressable>
          ) : null}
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
                    <ThemedText type="bodySmall" style={styles.countBadgeText}>
                      {group.countLabel}
                    </ThemedText>
                  </View>
                </View>
                <View style={styles.list}>
                  {group.schedules.map((schedule, index) => (
                    <View key={schedule.courseScheduleId}>
                      <ScheduleRow
                        schedule={schedule}
                        onPress={() =>
                          selecting
                            ? toggleSelected(schedule)
                            : setSelected(schedule)
                        }
                        selection={
                          selecting
                            ? {
                                selected: selection.ids.includes(schedule.courseScheduleId),
                                disabled: !allowedScheduleIds.has(schedule.courseScheduleId),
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
                </View>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.state}>
            {query.isLoading ? (
              <CourseScheduleListSkeleton />
            ) : query.isError ? (
              <ThemedText type="bodySmall" style={styles.emptyText}>
                Không thể tải danh sách lịch học.
              </ThemedText>
            ) : (
              <ThemedText type="bodySmall" style={styles.emptyText}>
                {search ? "Không tìm thấy lịch học phù hợp." : "Chưa có lịch học."}
              </ThemedText>
            )}
          </View>
        )}

        {visibleLinkedSchedules.length > 0 ? (
          <View style={styles.group}>
            <View style={styles.groupHeader}>
              <ThemedText type="subtitle" style={styles.groupTitle}>
                Lịch dùng chung từ khóa khác
              </ThemedText>
              <View style={styles.countBadge}>
                <ThemedText type="bodySmall" style={styles.countBadgeText}>
                  {visibleLinkedSchedules.length} lịch
                </ThemedText>
              </View>
            </View>
            <View style={styles.list}>
              {visibleLinkedSchedules.map((link, index) => (
                <View key={link.courseScheduleLinkId}>
                  <LinkedScheduleRow
                    link={link}
                    onPress={() => {
                      if (canUpdate) setEditingLink(link);
                    }}
                  />
                  {index < visibleLinkedSchedules.length - 1 ? (
                    <View style={styles.separator} />
                  ) : null}
                </View>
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
    <CourseScheduleFormSheet mode="create" visible={isCreateOpen} submitting={addSchedule.isPending} onClose={() => { if (!addSchedule.isPending) setIsCreateOpen(false); }} onSubmit={(request) => void createSchedule(request)} />
    <CourseScheduleLinkSheet
      visible={isLinkCreateOpen || Boolean(editingLink)}
      mode={editingLink ? "edit" : "create"}
      courseId={courseId}
      existingLinkedScheduleIds={existingLinkedScheduleIds}
      editingLink={editingLink}
      submitting={createLink.isPending || updateLink.isPending}
      deleting={deleteLink.isPending}
      onClose={() => {
        if (createLink.isPending || updateLink.isPending || deleteLink.isPending) return;
        setIsLinkCreateOpen(false);
        setEditingLink(undefined);
      }}
      onCreate={(request) => void handleCreateLink(request)}
      onUpdate={(linkId, request) => void handleUpdateLink(linkId, request)}
      onDelete={(linkId) => void handleDeleteLink(linkId)}
    />
  </>;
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
    link.sessionType === "REQUIRED" ? "bắt buộc required" : "tiêu chuẩn standard",
  ];
  return terms.filter(Boolean).join(" ").toLocaleLowerCase("vi-VN").includes(search);
}

function matchesSearch(schedule: CourseScheduleView, search: string) {
  if (!search) return true;
  const terms = [scheduleWeekdayLabel(schedule), schedule.startTime, schedule.endTime, schedule.branchName, schedule.status === "ACTIVE" ? "đang hoạt động active" : "đã tạm dừng inactive", schedule.startDate, schedule.endDate, ...schedule.staffAssignments.map((item) => item.fullName)];
  return terms.filter(Boolean).join(" ").toLocaleLowerCase("vi-VN").includes(search);
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: Spacing.three, paddingTop: Spacing.two, paddingBottom: Spacing.four, gap: 16 },
  contentWithBar: { paddingBottom: 140 },
  header: { paddingBottom: Spacing.two, gap: Spacing.two },
  linkTriggerButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: Colors.light.primary,
    backgroundColor: Colors.light.primarySoft,
    borderCurve: "continuous",
  },
  linkTriggerText: { color: Colors.light.primary, fontWeight: "600" },
  searchRow: { flexDirection: "row", alignItems: "center", gap: Spacing.three },
  searchField: { flex: 1, minWidth: 0 },
  addButton: { width: 48, height: 48, alignItems: "center", justifyContent: "center", borderRadius: radii.md, backgroundColor: Colors.light.primary, borderCurve: "continuous" },
  pressed: effects.pressed,
  groups: { gap: Spacing.four },
  group: { gap: Spacing.two },
  groupHeader: { minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: Spacing.two },
  groupTitle: { flex: 1, minWidth: 0, color: Colors.light.text },
  countBadge: { borderRadius: radii.pill, paddingHorizontal: Spacing.two, paddingVertical: 6, backgroundColor: Colors.light.primarySoft },
  countBadgeText: { color: Colors.light.primary, fontWeight: "700" },
  list: { overflow: "hidden" },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: Colors.light.divider },
  state: { paddingVertical: 48, alignItems: "center" },
  emptyText: { color: Colors.light.textSecondary, textAlign: "center" },
});
