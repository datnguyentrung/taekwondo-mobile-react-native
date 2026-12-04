import { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { BottomSheetWindow } from '@/shared/ui/BottomSheetWindow';
import { ThemedText } from '@/shared/ui/ThemedText';
import { AdminButton } from '@/shared/ui/admin/AdministrationPrimitives';
import { Colors, radii } from '@/theme';

const WHEEL_ITEM_HEIGHT = 40;
const WHEEL_VISIBLE_ITEMS = 5;
const WHEEL_HEIGHT = WHEEL_ITEM_HEIGHT * WHEEL_VISIBLE_ITEMS;
const WHEEL_PADDING = ((WHEEL_VISIBLE_ITEMS - 1) / 2) * WHEEL_ITEM_HEIGHT;

export interface DatePickerSheetProps {
  visible: boolean;
  title?: string;
  /** Date value in YYYY-MM-DD format. */
  value?: string;
  minYear?: number;
  maxYear?: number;
  presentation?: 'modal' | 'inline';
  onClose: () => void;
  onConfirm: (dateYmd: string) => void;
}

/**
 * Reusable bottom-sheet wheel date picker outputting YYYY-MM-DD.
 */
export function DatePickerSheet({
  visible,
  title = 'Chọn ngày',
  value,
  minYear = 1990,
  maxYear = new Date().getFullYear(),
  presentation = 'modal',
  onClose,
  onConfirm,
}: DatePickerSheetProps) {
  const [pickerYear, setPickerYear] = useState(maxYear);
  const [pickerMonth, setPickerMonth] = useState(1);
  const [pickerDay, setPickerDay] = useState(1);

  useEffect(() => {
    if (!visible) return;
    if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [y, m, d] = value.split('-').map(Number);
      setPickerYear(Math.min(maxYear, Math.max(minYear, y)));
      setPickerMonth(m);
      setPickerDay(d);
    } else {
      const now = new Date();
      setPickerYear(Math.min(maxYear, Math.max(minYear, now.getFullYear())));
      setPickerMonth(now.getMonth() + 1);
      setPickerDay(now.getDate());
    }
  }, [maxYear, minYear, value, visible]);

  const years = useMemo(
    () =>
      Array.from(
        { length: Math.max(1, maxYear - minYear + 1) },
        (_, index) => maxYear - index,
      ),
    [maxYear, minYear],
  );
  const months = useMemo(() => Array.from({ length: 12 }, (_, i) => i + 1), []);
  const daysInMonth = new Date(pickerYear, pickerMonth, 0).getDate();
  const days = useMemo(
    () => Array.from({ length: daysInMonth }, (_, i) => i + 1),
    [daysInMonth],
  );

  const handleConfirm = () => {
    const safeDay = Math.min(pickerDay, daysInMonth);
    const yyyy = String(pickerYear);
    const mm = String(pickerMonth).padStart(2, '0');
    const dd = String(safeDay).padStart(2, '0');
    onConfirm(`${yyyy}-${mm}-${dd}`);
  };

  return (
    <BottomSheetWindow
      presentation={presentation}
      visible={visible}
      title={title}
      accessibilityLabel={title}
      scrollable={false}
      onClose={onClose}
      footer={<AdminButton label="Xác nhận" onPress={handleConfirm} />}
    >
      <View style={styles.pickerRow}>
        <WheelColumn
          label="Ngày"
          items={days.map((d) => ({
            value: d,
            label: String(d).padStart(2, '0'),
          }))}
          selectedValue={Math.min(pickerDay, daysInMonth)}
          onChange={setPickerDay}
        />
        <WheelColumn
          label="Tháng"
          items={months.map((m) => ({
            value: m,
            label: `Tháng ${m}`,
          }))}
          selectedValue={pickerMonth}
          onChange={setPickerMonth}
        />
        <WheelColumn
          label="Năm"
          items={years.map((y) => ({
            value: y,
            label: String(y),
          }))}
          selectedValue={pickerYear}
          onChange={setPickerYear}
        />
      </View>
    </BottomSheetWindow>
  );
}

function WheelColumn({
  label,
  items,
  selectedValue,
  onChange,
}: {
  label: string;
  items: { value: number; label: string }[];
  selectedValue: number;
  onChange: (value: number) => void;
}) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetY = e.nativeEvent.contentOffset.y;
    const index = Math.max(
      0,
      Math.min(items.length - 1, Math.round(offsetY / WHEEL_ITEM_HEIGHT)),
    );
    const next = items[index];
    if (next && next.value !== selectedValue) {
      onChange(next.value);
    }
  };

  const scrollToSelected = () => {
    const idx = Math.max(
      0,
      items.findIndex((item) => item.value === selectedValue),
    );
    scrollRef.current?.scrollTo({
      y: idx * WHEEL_ITEM_HEIGHT,
      animated: false,
    });
  };

  return (
    <View style={styles.pickerCol}>
      <ThemedText type="caption" style={styles.pickerColLabel}>
        {label}
      </ThemedText>
      <View style={styles.wheelWrap}>
        <View pointerEvents="none" style={styles.wheelHighlight} />
        <ScrollView
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          snapToInterval={WHEEL_ITEM_HEIGHT}
          decelerationRate="fast"
          onLayout={scrollToSelected}
          onMomentumScrollEnd={handleScrollEnd}
          onScrollEndDrag={handleScrollEnd}
          contentContainerStyle={{ paddingVertical: WHEEL_PADDING }}
        >
          {items.map((item, idx) => {
            const selected = item.value === selectedValue;
            return (
              <Pressable
                key={item.value}
                onPress={() => {
                  scrollRef.current?.scrollTo({
                    y: idx * WHEEL_ITEM_HEIGHT,
                    animated: true,
                  });
                  onChange(item.value);
                }}
                style={styles.wheelItem}
              >
                <ThemedText
                  type="body"
                  style={selected ? styles.wheelTextSelected : styles.wheelText}
                >
                  {item.label}
                </ThemedText>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pickerRow: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 12,
  },
  pickerCol: {
    flex: 1,
    gap: 6,
  },
  pickerColLabel: {
    textAlign: 'center',
    color: Colors.light.textSecondary,
  },
  wheelWrap: {
    height: WHEEL_HEIGHT,
    position: 'relative',
  },
  wheelHighlight: {
    position: 'absolute',
    top: WHEEL_PADDING,
    left: 0,
    right: 0,
    height: WHEEL_ITEM_HEIGHT,
    borderRadius: radii.md,
    backgroundColor: Colors.light.primarySoft,
    borderWidth: 1,
    borderColor: Colors.light.primary,
  },
  wheelItem: {
    height: WHEEL_ITEM_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wheelText: {
    color: Colors.light.textSecondary,
  },
  wheelTextSelected: {
    color: Colors.light.primary,
    fontWeight: '700',
  },
});
