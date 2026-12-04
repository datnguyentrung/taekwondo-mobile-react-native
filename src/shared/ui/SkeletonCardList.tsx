import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { Colors, effects, radii } from '@/theme';

export interface SkeletonCardListProps {
  variant?: 'branch' | 'schedule' | 'lead';
  count?: number;
}

/**
 * Renders pulsing skeleton cards matching real card heights to prevent layout shift.
 */
export function SkeletonCardList({
  variant = 'branch',
  count = 4,
}: SkeletonCardListProps) {
  const opacity = useSharedValue(0.45);

  useEffect(() => {
    opacity.value = withRepeat(withTiming(0.95, { duration: 750 }), -1, true);
  }, [opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <View style={styles.list}>
      {Array.from({ length: count }, (_, index) => (
        <Animated.View key={index} style={[styles.card, animatedStyle]}>
          {variant === 'schedule' ? (
            <View style={styles.scheduleRow}>
              <View style={styles.scheduleBox} />
              <View style={styles.lines}>
                <View style={styles.lineHeaderRow}>
                  <View style={[styles.bar, styles.barTime]} />
                  <View style={[styles.bar, styles.barBadge]} />
                </View>
                <View style={[styles.bar, styles.barMedium]} />
              </View>
            </View>
          ) : variant === 'lead' ? (
            <View style={styles.lines}>
              <View style={styles.leadHeaderRow}>
                <View style={[styles.bar, styles.barTitle]} />
                <View style={[styles.bar, styles.barBadge]} />
              </View>
              <View style={styles.leadHeaderRow}>
                <View style={[styles.bar, styles.barShort]} />
                <View style={[styles.bar, styles.barTag]} />
              </View>
              <View style={styles.leadDivider} />
              <View style={styles.leadHeaderRow}>
                <View style={[styles.bar, styles.barShort]} />
                <View style={[styles.bar, styles.barShort]} />
              </View>
            </View>
          ) : (
            <View style={styles.lines}>
              <View style={styles.lineHeaderRow}>
                <View style={[styles.bar, styles.barTitle]} />
                <View style={[styles.bar, styles.barBadge]} />
              </View>
              <View style={[styles.bar, styles.barLong]} />
              <View style={[styles.bar, styles.barShort]} />
            </View>
          )}
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 12,
  },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.md,
    paddingHorizontal: 16,
    paddingVertical: 14,
    ...effects.soft,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  scheduleBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: Colors.light.backgroundElement,
  },
  lines: {
    flex: 1,
    gap: 10,
  },
  lineHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bar: {
    height: 14,
    borderRadius: 7,
    backgroundColor: Colors.light.backgroundElement,
  },
  barTitle: {
    width: '35%',
    height: 18,
  },
  barTime: {
    width: '44%',
    height: 18,
  },
  barBadge: {
    width: 82,
    height: 22,
    borderRadius: radii.pill,
  },
  barLong: {
    width: '86%',
  },
  barMedium: {
    width: '58%',
  },
  barShort: {
    width: '42%',
  },
  barTag: {
    width: 68,
    height: 20,
    borderRadius: 6,
  },
  leadHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  leadDivider: {
    height: 1,
    backgroundColor: '#F2F4F7',
    marginVertical: 2,
  },
});
