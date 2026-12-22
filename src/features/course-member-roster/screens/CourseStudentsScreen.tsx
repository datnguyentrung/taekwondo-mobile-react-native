import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { RosterListSkeleton } from '../components/RosterSkeletons';
import { Plus } from 'reicon-react-native';

import {
  AnnouncementSelectableRow,
  AnnouncementSelectionBar,
  usePersonAnnouncementSelection,
} from '@/features/announcement';
import { Permission, useCan } from '@/features/authorization';
import { studentEnrollmentApi } from '@/features/student-enrollment/api/studentEnrollmentApi';
import type { StudentEnrollmentResponse } from '@/features/student-enrollment/api/student-enrollment.dto';
import StackScreenLayout from '@/routes/navigation/layouts/StackScreenLayout';
import { BottomSheetWindow } from '@/shared/ui/BottomSheetWindow';
import { AppIcon } from '@/shared/ui/AppIcon';
import { UserAvatar } from '@/shared/ui/UserAvatar';
import { ThemedText } from '@/shared/ui/ThemedText';
import { AdminAddIconButton, AdminListRow, AdminSearchField, AdminSectionHeader } from '@/shared/ui/admin/AdministrationPrimitives';
import { PrimaryActionButton } from '@/shared/ui/commerce/CommercePrimitives';
import { Colors, effects, radii, Spacing } from '@/theme';
import { useCourseStudents } from '../queries/courseMemberRosterQueries';

export function CourseStudentsScreen({ courseId }: { courseId: string }) {
  const router = useRouter();
  const canAdd = useCan(Permission.COURSE_PURCHASE_CREATE);
  const [search, setSearch] = useState('');
  const [pickerState, setPickerState] = useState<{
    studentCode: string;
    studentName: string;
    enrollments: StudentEnrollmentResponse[];
  } | null>(null);
  const students = useCourseStudents(courseId);
  const announceSelection = usePersonAnnouncementSelection('course-students');

  const navigateToEnrollment = (studentCode: string, enrollmentId: string) => {
    setPickerState(null);
    router.push(`/students/${studentCode}/courses/${enrollmentId}` as never);
  };

  const handleStudentPress = async (person: { personCode?: string | null; fullName: string }) => {
    if (!person.personCode) {
      Alert.alert('Thông báo', 'Học viên chưa có mã học viên.');
      return;
    }
    try {
      const enrollments = await studentEnrollmentApi.getDetailedByStudent(person.personCode);
      const matching = enrollments.filter((item) =>
        item.courseSchedules?.some((s) => s.courseId === courseId),
      );
      const candidates = matching.length > 0 ? matching : enrollments;
      if (candidates.length === 0) {
        Alert.alert('Thông báo', 'Không tìm thấy lượt đăng ký phù hợp trong khóa học này.');
        return;
      }
      if (candidates.length === 1) {
        navigateToEnrollment(person.personCode, candidates[0].studentEnrollmentId);
        return;
      }
      setPickerState({
        studentCode: person.personCode,
        studentName: person.fullName,
        enrollments: candidates,
      });
    } catch {
      Alert.alert('Lỗi', 'Không thể tải danh sách lượt đăng ký của học viên.');
    }
  };
  const visibleStudents = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('vi-VN');
    return (students.data ?? []).filter((person) =>
      `${person.fullName} ${person.personCode ?? ''}`.toLocaleLowerCase('vi-VN').includes(term),
    );
  }, [students.data, search]);

  return (
    <StackScreenLayout
      title="Học viên"
      scrollEnabled={false}
      refreshEnabled={false}
      floatingContent={
        announceSelection.canSelect && (students.data?.length ?? 0) > 0 ? (
          <AnnouncementSelectionBar
            selecting={announceSelection.selecting}
            selectedCount={announceSelection.ids.length}
            maxTargets={announceSelection.maxTargets}
            noun="học viên"
            startLabel="Chọn nhiều học viên để gửi"
            onStart={announceSelection.start}
            onCancel={announceSelection.cancel}
            onSend={announceSelection.send}
            sendDisabled={announceSelection.sendDisabled}
          />
        ) : undefined
      }
    >
      <FlatList
        data={visibleStudents}
        extraData={announceSelection.ids}
        keyExtractor={(person) => person.personId}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={students.isRefetching} onRefresh={() => void students.refetch()} tintColor={Colors.light.primary} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.searchRow}>
              <View style={styles.grow}>
                <AdminSearchField value={search} onChangeText={setSearch} placeholder="Tìm học viên" />
              </View>
              {canAdd ? (
                <AdminAddIconButton
                  accessibilityLabel="Thêm học viên"
                  onPress={() => router.push(`/courses/${courseId}/register`)}
                />
              ) : null}
            </View>
            <AdminSectionHeader title="Danh sách học viên" />
          </View>
        }
        renderItem={({ item: person }) =>
          announceSelection.selecting ? (
            <AnnouncementSelectableRow
              selected={announceSelection.ids.includes(person.personId)}
              label={`Chọn học viên ${person.fullName}`}
              onPress={() => announceSelection.toggle(person)}
            >
              <AdminListRow
                leading={<UserAvatar name={person.fullName} imageUrl={person.faceImagePath} gender={person.gender} size={48} />}
                title={person.fullName}
                subtitle={person.personCode ?? undefined}
              />
            </AnnouncementSelectableRow>
          ) : (
            <AdminListRow
              leading={<UserAvatar name={person.fullName} imageUrl={person.faceImagePath} gender={person.gender} size={48} />}
              title={person.fullName}
              subtitle={person.personCode ?? undefined}
              onPress={() =>
                router.push(
                  `/students/${person.personId}?title=${encodeURIComponent(person.fullName)}` as any,
                )
              }
            />
          )
        }
        ListEmptyComponent={students.isPending ? (
          <View style={styles.state}><RosterListSkeleton /></View>
        ) : students.isError ? (
          <View style={styles.state}>
            <ThemedText type="bodySmall" selectable>Không thể tải danh sách học viên.</ThemedText>
            <PrimaryActionButton title="Thử lại" variant="outline" onPress={() => void students.refetch()} />
          </View>
        ) : (
          <View style={styles.state}>
            <ThemedText type="bodySmall" style={styles.secondary}>
              {search.trim() ? 'Không tìm thấy kết quả phù hợp.' : 'Chưa có học viên đang theo học khóa học.'}
            </ThemedText>
          </View>
        )}
      />
      <BottomSheetWindow
        visible={Boolean(pickerState)}
        onClose={() => setPickerState(null)}
        title={pickerState ? `Chọn lượt đăng ký — ${pickerState.studentName}` : 'Chọn lượt đăng ký'} keyboardAware={false}
      >
        <View style={styles.pickerList}>
          {(pickerState?.enrollments ?? []).map((item) => (
            <AdminListRow
              key={item.studentEnrollmentId}
              title={`Lượt đăng ký #${item.studentEnrollmentId.slice(0, 8)}`}
              subtitle={`${item.startDate} → ${item.endDate} · ${item.status}`}
              onPress={() =>
                pickerState &&
                navigateToEnrollment(pickerState.studentCode, item.studentEnrollmentId)
              }
            />
          ))}
        </View>
      </BottomSheetWindow>
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.three, paddingBottom: Spacing.six },
  header: { gap: Spacing.threeAndHalf, paddingBottom: Spacing.threeAndHalf },
  searchRow: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.twoAndHalf },
  grow: { flex: 1 },
  add: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.light.primary, borderRadius: radii.md },
  state: { alignItems: 'center', paddingVertical: Spacing.five, gap: Spacing.three },
  secondary: { color: Colors.light.textSecondary, textAlign: 'center' },
  pickerList: { gap: Spacing.two },
});
