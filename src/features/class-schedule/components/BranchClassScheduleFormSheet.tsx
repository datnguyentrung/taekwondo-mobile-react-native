import { useEffect, useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import { Trash6 } from 'reicon-react-native';

import { AppIcon } from '@/shared/ui/AppIcon';
import { BottomSheetWindow } from '@/shared/ui/BottomSheetWindow';
import { FloatingActionBar } from '@/shared/ui/FloatingActionBar';
import { TimePickerSheet } from '@/shared/ui/TimePickerSheet';
import {
  AdminButton,
  AdminChip,
  AdminPickerField,
} from '@/shared/ui/admin/AdministrationPrimitives';
import { ThemedText } from '@/shared/ui/ThemedText';
import { Colors } from '@/theme';
import type {
  ClassScheduleCreateRequest,
  ClassScheduleResponse,
} from '../api/class-schedule.dto';
import {
  ScheduleLocationLabel,
  ScheduleLocationValues,
  ScheduleStatusValues,
  WeekdayLabel,
  type ScheduleLocation,
  type ScheduleStatus,
  type Weekday,
} from '../constants/class-schedule.constants';
import {
  formatScheduleTime,
  ORDERED_WEEKDAYS,
  validateClassScheduleForm,
} from '../domain/branchClassSchedule.domain';

export interface BranchClassScheduleFormSheetProps {
  visible: boolean;
  branchId: number;
  schedule?: ClassScheduleResponse;
  submitting?: boolean;
  deleting?: boolean;
  onClose: () => void;
  onSubmit: (request: ClassScheduleCreateRequest) => Promise<void> | void;
  onDelete?: (schedule: ClassScheduleResponse) => void;
}

const SCHEDULE_STATUS_LABELS: Record<ScheduleStatus, string> = {
  ACTIVE: 'Đang mở',
  INACTIVE: 'Tạm dừng',
};

/**
 * Bottom sheet form for creating or editing a branch class schedule.
 */
export function BranchClassScheduleFormSheet({
  visible,
  branchId,
  schedule,
  submitting = false,
  deleting = false,
  onClose,
  onSubmit,
  onDelete,
}: BranchClassScheduleFormSheetProps) {
  const isEditing = Boolean(schedule);
  const [weekday, setWeekday] = useState<Weekday>('MONDAY');
  const [startTime, setStartTime] = useState('17:30');
  const [endTime, setEndTime] = useState('19:00');
  const [location, setLocation] = useState<ScheduleLocation>('INDOOR');
  const [status, setStatus] = useState<ScheduleStatus>('ACTIVE');
  const [activeTimeField, setActiveTimeField] = useState<'start' | 'end' | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setWeekday(schedule?.weekday ?? 'MONDAY');
    setStartTime(formatScheduleTime(schedule?.startTime) || '17:30');
    setEndTime(formatScheduleTime(schedule?.endTime) || '19:00');
    setLocation(schedule?.location ?? 'INDOOR');
    setStatus(schedule?.status ?? 'ACTIVE');
    setActiveTimeField(null);
    setErrorMessage(null);
  }, [schedule, visible]);

  const handleSave = () => {
    const result = validateClassScheduleForm({
      branchId,
      weekday,
      location,
      status,
      startTime,
      endTime,
    });
    if (!result.valid) {
      setErrorMessage(result.error);
      return;
    }
    setErrorMessage(null);
    void onSubmit(result.request);
  };

  return (
    <BottomSheetWindow
      visible={visible}
      title={isEditing ? 'Chỉnh sửa khung giờ học' : 'Thêm khung giờ học'}
      accessibilityLabel={isEditing ? 'Chỉnh sửa khung giờ học' : 'Thêm khung giờ học'}
      onClose={onClose}
      overlay={
        <TimePickerSheet
          presentation="inline"
          visible={activeTimeField !== null}
          title={activeTimeField === 'start' ? 'Chọn giờ bắt đầu' : 'Chọn giờ kết thúc'}
          value={activeTimeField === 'start' ? startTime : endTime}
          onClose={() => setActiveTimeField(null)}
          onConfirm={(selectedTime) => {
            if (activeTimeField === 'start') {
              setStartTime(selectedTime);
            } else if (activeTimeField === 'end') {
              setEndTime(selectedTime);
            }
            setActiveTimeField(null);
          }}
        />
      }
      footer={
        isEditing && schedule && onDelete ? (
          <FloatingActionBar
            placement="sheet"
            actions={[
              {
                key: 'save',
                label: 'Lưu thay đổi',
                variant: 'primary',
                flex: 1,
                loading: submitting,
                disabled: deleting,
                onPress: handleSave,
              },
              {
                key: 'delete',
                label: '',
                accessibilityLabel: 'Xóa khung giờ học',
                variant: 'ghost',
                flex: 0,
                disabled: submitting || deleting,
                onPress: () => onDelete(schedule),
                style: styles.deleteButton,
                icon: (
                  <AppIcon
                    icon={<Trash6 />}
                    size={26}
                    color={Colors.light.error}
                  />
                ),
              },
            ]}
          />
        ) : (
          <AdminButton
            label={isEditing ? 'Lưu thay đổi' : 'Tạo khung giờ'}
            variant="primary"
            loading={submitting}
            onPress={handleSave}
          />
        )
      }
    >
      <View style={styles.formContainer}>
        <View style={styles.section}>
          <ThemedText type="featureLabel" style={styles.sectionTitle}>
            Ngày học trong tuần
          </ThemedText>
          <View style={styles.chipRow}>
            {ORDERED_WEEKDAYS.map((day) => (
              <AdminChip
                key={day}
                label={WeekdayLabel[day]}
                selected={weekday === day}
                onPress={() => setWeekday(day)}
              />
            ))}
          </View>
        </View>

        <View style={styles.timeRow}>
          <View style={styles.timeField}>
            <AdminPickerField
              label="Giờ bắt đầu"
              valueLabel={startTime || undefined}
              placeholder="Chọn giờ"
              onPress={() => {
                Keyboard.dismiss();
                setActiveTimeField('start');
              }}
            />
          </View>
          <View style={styles.timeField}>
            <AdminPickerField
              label="Giờ kết thúc"
              valueLabel={endTime || undefined}
              placeholder="Chọn giờ"
              onPress={() => {
                Keyboard.dismiss();
                setActiveTimeField('end');
              }}
            />
          </View>
        </View>

        <View style={styles.section}>
          <ThemedText type="featureLabel" style={styles.sectionTitle}>
            Địa điểm tập
          </ThemedText>
          <View style={styles.chipRow}>
            {ScheduleLocationValues.map((item) => (
              <AdminChip
                key={item}
                label={ScheduleLocationLabel[item]}
                selected={location === item}
                onPress={() => setLocation(item)}
              />
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <ThemedText type="featureLabel" style={styles.sectionTitle}>
            Trạng thái
          </ThemedText>
          <View style={styles.chipRow}>
            {ScheduleStatusValues.map((item) => (
              <AdminChip
                key={item}
                label={SCHEDULE_STATUS_LABELS[item]}
                selected={status === item}
                onPress={() => setStatus(item)}
              />
            ))}
          </View>
        </View>

        {errorMessage ? (
          <ThemedText type="bodySmall" style={styles.errorText}>
            {errorMessage}
          </ThemedText>
        ) : null}
      </View>
    </BottomSheetWindow>
  );
}

const styles = StyleSheet.create({
  formContainer: {
    paddingTop: 16,
    paddingBottom: 24,
    gap: 16,
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  timeRow: {
    flexDirection: 'row',
    gap: 12,
  },
  timeField: {
    flex: 1,
  },
  errorText: {
    color: Colors.light.error,
  },
  deleteButton: {
    width: 48,
    minWidth: 48,
    paddingHorizontal: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
  },
});
