import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";
import { RosterListSkeleton } from "../components/RosterSkeletons";

import { useCourseDetail } from "@/features/course/queries/courseCatalogQueries";
import { Permission, useCan } from "@/features/authorization";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { MOBILE_LIST_END_REACHED_THRESHOLD } from "@/infrastructure/query/infiniteList.config";
import { useShortListPrefetch } from "@/infrastructure/query/useShortListPrefetch";
import { Trash6 } from "reicon-react-native";
import { AppIcon } from "@/shared/ui/AppIcon";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { InfiniteListFooter } from "@/shared/ui/InfiniteListFooter";
import { useToast } from "@/shared/ui/Toast";
import {
  useDeleteCourseScheduleStaffAssignment,
  useEndCourseScheduleStaffAssignment,
} from "@/features/course-staff-assignment/queries/courseStaffAssignmentQueries";
import type { ClassSessionCalendarResponse } from "@/features/class-session/api/class-session.dto";
import { SessionDetailSheet } from "@/features/class-session/components/SessionDetailSheet/SessionDetailSheet";
import {
  AdminAddIconButton,
  AdminSearchField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { UserAvatar } from "@/shared/ui/UserAvatar";
import { CourseStudentsScreen } from "./CourseStudentsScreen";
import {
  PrimaryActionButton,
  SurfaceCard,
} from "@/shared/ui/commerce/CommercePrimitives";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, effects, radii, Spacing } from "@/theme";

import {
  courseMemberConfig,
  type CourseMemberKind,
  type RosterAssignment,
  type RosterMember,
} from "../domain/courseMemberRoster";
import { useCourseStaffRoster } from "../queries/courseMemberRosterQueries";

type Props = { courseId: string; memberKind: CourseMemberKind };

function MemberCard({
  member,
  onPressPerson,
  onPressSchedule,
}: {
  member: RosterMember;
  onPressPerson: () => void;
  onPressSchedule: (assignment: RosterAssignment) => void;
}) {
  return (
    <SurfaceCard soft>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Xem chi tiết ${member.person.fullName}`}
        onPress={onPressPerson}
        style={({ pressed }) => [
          styles.memberHeader,
          pressed ? styles.pressed : null,
        ]}
      >
        <UserAvatar
          name={member.person.fullName}
          imageUrl={member.person.faceImagePath}
          gender={member.person.gender}
          size={48}
        />
        <View style={styles.flex}>
          <ThemedText type="bodySmall" style={styles.strongText}>
            {member.person.fullName}
          </ThemedText>
          {member.person.personCode ? (
            <ThemedText type="caption" style={styles.secondaryText}>
              {member.person.personCode}
            </ThemedText>
          ) : null}
        </View>
      </Pressable>
      <View style={styles.assignmentList}>
        {member.assignments.map((assignment) => (
          <Pressable
            key={assignment.id}
            accessibilityRole="button"
            accessibilityLabel={`Xem lịch ${assignment.scheduleLabel}`}
            onPress={() => onPressSchedule(assignment)}
            style={({ pressed }) => [
              styles.assignmentRow,
              pressed ? styles.pressed : null,
            ]}
          >
            <View style={styles.flex}>
              <ThemedText type="caption" style={styles.strongText}>
                {assignment.scheduleLabel}
              </ThemedText>
              <ThemedText type="caption" style={styles.secondaryText}>
                {assignment.startDate} →{" "}
                {assignment.endDate ?? "Không thời hạn"}
              </ThemedText>
            </View>
            {assignment.roleLabel ? (
              <View
                style={
                  assignment.role === "PRIMARY_COACH"
                    ? styles.primaryBadge
                    : styles.roleBadge
                }
              >
                <ThemedText
                  type="caption"
                  style={
                    assignment.role === "PRIMARY_COACH"
                      ? styles.primaryBadgeText
                      : styles.roleBadgeText
                  }
                >
                  {assignment.roleLabel}
                </ThemedText>
              </View>
            ) : null}
          </Pressable>
        ))}
      </View>
    </SurfaceCard>
  );
}

export function CourseMemberRosterScreen(props: Props) {
  return props.memberKind === 'students'
    ? <CourseStudentsScreen courseId={props.courseId} />
    : <CourseStaffRosterScreen courseId={props.courseId} memberKind={props.memberKind} />;
}

function CourseStaffRosterScreen({ courseId, memberKind }: { courseId: string; memberKind: Exclude<CourseMemberKind, 'students'> }) {
  const router = useRouter();
  const config = courseMemberConfig[memberKind];
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [selectedSchedule, setSelectedSchedule] = useState<{
    member: RosterMember;
    assignment: RosterAssignment;
  } | null>(null);
  const [confirmAction, setConfirmAction] = useState<"end" | "delete" | null>(
    null,
  );
  const toast = useToast();
  const endAssignment = useEndCourseScheduleStaffAssignment(courseId);
  const deleteAssignment = useDeleteCourseScheduleStaffAssignment(
    courseId,
    selectedSchedule?.assignment.scheduleId ?? "",
  );

  const handleConfirmAction = async () => {
    if (!selectedSchedule || !confirmAction) return;
    const action = confirmAction;
    const assignmentId = selectedSchedule.assignment.id;
    setConfirmAction(null);
    try {
      if (action === "end") {
        await endAssignment.mutateAsync(assignmentId);
        toast.show({ message: "Đã dừng phân công lịch.", variant: "success" });
      } else {
        await deleteAssignment.mutateAsync(assignmentId);
        toast.show({ message: "Đã xóa phân công lịch.", variant: "success" });
      }
      setSelectedSchedule(null);
    } catch {
      toast.show({
        message:
          action === "end"
            ? "Không thể dừng phân công lịch."
            : "Không thể xóa phân công lịch.",
        variant: "error",
      });
    }
  };
  const canAddStaff = useCan(Permission.COURSE_STAFF_ASSIGNMENT_CREATE);
  const canAdd = canAddStaff;
  const roster = useCourseStaffRoster(courseId, memberKind, search);
  const courseQuery = useCourseDetail(courseId);

  useEffect(() => {
    const timeout = setTimeout(() => setSearch(searchInput.trim()), 350);
    return () => clearTimeout(timeout);
  }, [searchInput]);

  const isInitialLoading = roster.isInitialLoading;
  const isFiltered = search.length > 0;
  const shortListPrefetch = useShortListPrefetch({
    identity: `${courseId}:${memberKind}:${search}`,
    hasNextPage: Boolean(roster.hasNextPage),
    isFetchingNextPage: roster.isFetchingNextPage,
    loadNextPage: roster.loadNextPage,
  });

  return (
    <StackScreenLayout
      title={config.title}
      scrollEnabled={false}
      refreshEnabled={false}
    >
      <FlatList
        data={roster.members}
        keyExtractor={(item) => item.person.personId}
        renderItem={({ item }) => (
          <MemberCard
            member={item}
            onPressPerson={() =>
              router.push(`/students/${item.person.personId}?personType=coach`)
            }
            onPressSchedule={(assignment) =>
              setSelectedSchedule({ member: item, assignment })
            }
          />
        )}
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={roster.isRefreshing}
            onRefresh={() => void roster.refreshFirstPage()}
            tintColor={Colors.light.primary}
            colors={[Colors.light.primary]}
          />
        }
        onLayout={shortListPrefetch.onLayout}
        onContentSizeChange={shortListPrefetch.onContentSizeChange}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={ListSeparator}
        ListHeaderComponent={
          <View style={styles.listHeader}>
            <View style={styles.searchRow}>
              <View style={styles.searchField}>
                <AdminSearchField
                  value={searchInput}
                  onChangeText={setSearchInput}
                  placeholder={`Tìm ${config.title.toLowerCase()}`}
                />
              </View>
              {canAdd ? (
                <AdminAddIconButton
                  accessibilityLabel={`Thêm ${config.title.toLowerCase()}`}
                  onPress={() =>
                    router.push({
                      pathname: "/courses/[courseId]/members/[memberKind]/assign",
                      params: { courseId, memberKind },
                    })
                  }
                />
              ) : null}
            </View>
          </View>
        }
        ListEmptyComponent={
          isInitialLoading ? (
            <View style={styles.state}>
            <RosterListSkeleton />
            </View>
          ) : roster.isError ? (
            <View style={styles.state}>
              <ThemedText type="bodySmall" style={styles.emptyText}>
                Không thể tải danh sách.
              </ThemedText>
              <PrimaryActionButton
                title="Thử lại"
                variant="outline"
                onPress={() => void roster.refreshFirstPage()}
              />
            </View>
          ) : (
            <View style={styles.state}>
              <ThemedText type="bodySmall" style={styles.emptyText}>
                {isFiltered
                  ? "Không tìm thấy kết quả phù hợp."
                  : config.emptyText}
              </ThemedText>
            </View>
          )
        }
        onEndReached={() => void roster.loadNextPage()}
        onEndReachedThreshold={MOBILE_LIST_END_REACHED_THRESHOLD}
        ListFooterComponent={
          <InfiniteListFooter
            hasItems={roster.members.length > 0}
            isLoading={roster.isFetchingNextPage}
            isError={roster.isLoadMoreError}
            onRetry={() => void roster.retryNextPage()}
          />
        }
      />
      <SessionDetailSheet
        visible={Boolean(selectedSchedule)}
        endDate={selectedSchedule?.assignment.endDate}
        session={
          selectedSchedule
            ? ({
                classSessionId: selectedSchedule.assignment.scheduleId,
                courseId,
                courseName:
                  courseQuery.data?.name ||
                  selectedSchedule.assignment.scheduleLabel,
                sessionDate: selectedSchedule.assignment.startDate,
                startTime: "",
                endTime: "",
                status: "SCHEDULED",
                attendanceClosed: false,
                primaryCoach: selectedSchedule.member.person,
                branch: selectedSchedule.assignment.branch,
              } satisfies ClassSessionCalendarResponse)
            : null
        }
        onClose={() => setSelectedSchedule(null)}
        customFooter={
          <FloatingActionBar
            placement="sheet"
            actions={[
              {
                key: "end-assignment",
                label: "Dừng phân công",
                variant: "primary",
                requiresNetwork: true,
                disabled: endAssignment.isPending || deleteAssignment.isPending,
                loading: endAssignment.isPending,
                onPress: () => setConfirmAction("end"),
              },
              {
                key: "delete-assignment",
                label: "",
                accessibilityLabel: "Xóa phân công lịch",
                variant: "ghost",
                requiresNetwork: true,
                disabled: endAssignment.isPending || deleteAssignment.isPending,
                flex: 0,
                style: {
                  width: 44,
                  minWidth: 44,
                  paddingHorizontal: 0,
                  backgroundColor: "transparent",
                  borderWidth: 0,
                },
                icon: (
                  <AppIcon
                    icon={<Trash6 />}
                    size={26}
                    color={Colors.light.error}
                  />
                ),
                onPress: () => setConfirmAction("delete"),
              },
            ]}
          />
        }
      />
      <ConfirmationDialog
        requiresNetwork
        visible={confirmAction !== null}
        title={
          confirmAction === "delete"
            ? "Xóa phân công lịch"
            : "Dừng phân công lịch"
        }
        description={
          confirmAction === "delete"
            ? `Bạn có chắc chắn muốn xóa phân công "${selectedSchedule?.assignment.scheduleLabel ?? ""}" của ${selectedSchedule?.member.person.fullName ?? ""}? Thao tác này không thể hoàn tác.`
            : `Bạn có chắc chắn muốn dừng phân công "${selectedSchedule?.assignment.scheduleLabel ?? ""}" của ${selectedSchedule?.member.person.fullName ?? ""}?`
        }
        confirmLabel={confirmAction === "delete" ? "Xóa" : "Dừng phân công"}
        cancelLabel="Hủy"
        confirmVariant="danger"
        onCancel={() => setConfirmAction(null)}
        onConfirm={handleConfirmAction}
      />
    </StackScreenLayout>
  );
}

function ListSeparator() {
  return <View style={styles.listGap} />;
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  searchRow: { flexDirection: "row", gap: 12, alignItems: "center" },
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
  listContent: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 20, paddingBottom: 32 },
  listHeader: { gap: 14, marginBottom: 14 },
  listGap: { height: 12 },
  state: {
    alignItems: "center",
    gap: 12,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.four,
  },
  footer: { alignItems: "center", paddingTop: 16 },
  emptyText: { color: Colors.light.textSecondary, textAlign: "center" },
  memberHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  strongText: { color: Colors.light.text, fontWeight: "600" },
  secondaryText: { color: Colors.light.textSecondary },
  assignmentList: { gap: 8, paddingTop: 4 },
  assignmentRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "flex-start",
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.light.divider,
  },
  roleBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: Colors.light.backgroundElement,
  },
  roleBadgeText: { color: Colors.light.textSecondary },
  primaryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: Colors.light.primarySoft,
  },
  primaryBadgeText: { color: Colors.light.primary, fontWeight: "700" },
});
