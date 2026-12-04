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

const WHEEL_ITEM_HEIGHT = 44;
const WHEEL_VISIBLE_ITEMS = 5;
const WHEEL_HEIGHT = WHEEL_ITEM_HEIGHT * WHEEL_VISIBLE_ITEMS;
const WHEEL_PADDING = ((WHEEL_VISIBLE_ITEMS - 1) / 2) * WHEEL_ITEM_HEIGHT;

export interface TimePickerSheetProps {
  visible: boolean;
  title?: string;
  /** Time value in HH:mm format. */
  value?: string;
  presentation?: 'modal' | 'inline';
  onClose: () => void;
  onConfirm: (timeHhMm: string) => void;
}

/**
 * Reusable bottom-sheet wheel time picker outputting HH:mm.
 */
export function TimePickerSheet({
  visible,
  title = 'Chọn giờ',
  value,
  presentation = 'modal',
  onClose,
  onConfirm,
}: TimePickerSheetProps) {
  const [hour, setHour] = useState(17);
  const [minute, setMinute] = useState(30);

  useEffect(() => {
    if (!visible) return;
    if (value && /^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
      const [h, m] = value.split(':').map(Number);
      setHour(h);
      setMinute(m);
    } else {
      setHour(17);
      setMinute(30);
    }
  }, [value, visible]);

  const hours = useMemo(() => Array.from({ length: 24 }, (_, i) => i), []);
  const minutes = useMemo(() => Array.from({ length: 60 }, (_, i) => i), []);

  const handleConfirm = () => {
    const hh = String(hour).padStart(2, '0');
    const mm = String(minute).padStart(2, '0');
    onConfirm(`${hh}:${mm}`);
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
          label="Giờ"
          items={hours.map((h) => ({
            value: h,
            label: String(h).padStart(2, '0'),
          }))}
          selectedValue={hour}
          onChange={setHour}
        />
        <WheelColumn
          label="Phút"
          items={minutes.map((m) => ({
            value: m,
            label: String(m).padStart(2, '0'),
          }))}
          selectedValue={minute}
          onChange={setMinute}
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
          nestedScrollEnabled
          directionalLockEnabled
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
    gap: 16,
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 20,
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
