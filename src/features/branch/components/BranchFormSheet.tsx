import { useEffect, useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';

import { BottomSheetWindow } from '@/shared/ui/BottomSheetWindow';
import { DatePickerSheet } from '@/shared/ui/DatePickerSheet';
import {
  AdminButton,
  AdminChip,
  AdminField,
  AdminPickerField,
} from '@/shared/ui/admin/AdministrationPrimitives';
import { ThemedText } from '@/shared/ui/ThemedText';
import { formatDateYMD } from '@/shared/utils/dateTime';
import { Colors } from '@/theme';
import type { BranchCreateRequest, BranchResponse } from '../api/branch.dto';
import {
  BranchLocationLabel,
  BranchLocationValues,
  BranchStatusLabel,
  BranchStatusValues,
  type BranchLocation,
  type BranchStatus,
} from '../constants/branch.constants';
import {
  formatBranchOpenedDate,
  validateBranchForm,
} from '../domain/branch.domain';

export interface BranchFormSheetProps {
  visible: boolean;
  branch?: BranchResponse;
  submitting?: boolean;
  onClose: () => void;
  onSubmit: (request: BranchCreateRequest) => Promise<void> | void;
}

/**
 * Bottom sheet form for creating or updating a branch.
 */
export function BranchFormSheet({
  visible,
  branch,
  submitting = false,
  onClose,
  onSubmit,
}: BranchFormSheetProps) {
  const isEditing = Boolean(branch);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [hotline, setHotline] = useState('');
  const [openedDate, setOpenedDate] = useState('');
  const [branchLocation, setBranchLocation] = useState<BranchLocation>('INDOOR');
  const [status, setStatus] = useState<BranchStatus>('OPERATING');
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setName(branch?.name ?? '');
    setAddress(branch?.address ?? '');
    setHotline(branch?.hotline ?? '');
    setOpenedDate(branch?.openedDate ?? formatDateYMD(Date.now()));
    setBranchLocation(branch?.branchLocation ?? 'INDOOR');
    setStatus(branch?.status ?? 'OPERATING');
    setDatePickerOpen(false);
    setErrorMessage(null);
  }, [branch, visible]);

  const handleSave = () => {
    const result = validateBranchForm({
      name,
      address,
      hotline,
      openedDate,
      branchLocation,
      status,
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
      title={isEditing ? 'Chỉnh sửa cơ sở' : 'Thêm cơ sở mới'}
      accessibilityLabel={isEditing ? 'Chỉnh sửa cơ sở' : 'Thêm cơ sở mới'}
      onClose={onClose}
      footer={
        <AdminButton requiresNetwork
          label={isEditing ? 'Lưu thay đổi' : 'Tạo cơ sở'}
          variant="primary"
          loading={submitting}
          onPress={handleSave}
        />
      }
      overlay={
        <DatePickerSheet
          presentation="inline"
          visible={datePickerOpen}
          title="Chọn ngày khai trương"
          value={openedDate}
          minYear={1990}
          maxYear={new Date().getFullYear()}
          onClose={() => setDatePickerOpen(false)}
          onConfirm={(selectedYmd) => {
            setOpenedDate(selectedYmd);
            setDatePickerOpen(false);
          }}
        />
      }
    >
      <View style={styles.formContainer}>
        <AdminField
          label="Tên cơ sở"
          value={name}
          onChangeText={setName}
          placeholder="VD: Cơ sở Trung tâm"
        />
        <AdminField
          label="Địa chỉ"
          value={address}
          onChangeText={setAddress}
          placeholder="Nhập địa chỉ cơ sở"
          multiline
        />
        <AdminField
          label="Hotline"
          value={hotline}
          onChangeText={setHotline}
          placeholder="VD: 0912345678"
          keyboardType="phone-pad"
        />
        <AdminPickerField
          label="Ngày khai trương"
          valueLabel={
            /^\d{4}-\d{2}-\d{2}$/.test(openedDate)
              ? formatBranchOpenedDate(openedDate)
              : undefined
          }
          placeholder="Chọn ngày khai trương"
          onPress={() => {
            Keyboard.dismiss();
            setDatePickerOpen(true);
          }}
        />
        <View style={styles.statusSection}>
          <ThemedText type="featureLabel" style={styles.sectionTitle}>
            Hình thức địa điểm
          </ThemedText>
          <View style={styles.statusRow}>
            {BranchLocationValues.map((item) => (
              <AdminChip
                key={item}
                label={BranchLocationLabel[item]}
                selected={branchLocation === item}
                onPress={() => setBranchLocation(item)}
              />
            ))}
          </View>
        </View>
        <View style={styles.statusSection}>
          <ThemedText type="featureLabel" style={styles.sectionTitle}>
            Trạng thái hoạt động
          </ThemedText>
          <View style={styles.statusRow}>
            {BranchStatusValues.map((item) => (
              <AdminChip
                key={item}
                label={BranchStatusLabel[item]}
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
  statusSection: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  errorText: {
    color: Colors.light.error,
  },
});
