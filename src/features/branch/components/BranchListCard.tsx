import { Pressable, StyleSheet, View } from 'react-native';
import {
  Call,
  ChevronRight,
  Globe,
  Home,
  Location,
  Sun,
} from 'reicon-react-native';

import { AppIcon } from '@/shared/ui/AppIcon';
import { ThemedText } from '@/shared/ui/ThemedText';
import { activeEffect, Colors, effects, radii } from '@/theme';
import type { BranchSimpleResponse } from '../api/branch.dto';
import {
  BranchLocationLabel,
  type BranchLocation,
} from '../constants/branch.constants';

export interface BranchListCardProps {
  branch: BranchSimpleResponse;
  onPress: () => void;
}

function LocationPill({ location }: { location?: BranchLocation }) {
  if (!location) return null;

  const config = getLocationBadgeConfig(location);

  return (
    <View style={[styles.pill, { backgroundColor: config.backgroundColor }]}>
      <AppIcon icon={config.icon} size={14} color={config.color} />
      <ThemedText
        type="caption"
        style={[styles.pillText, { color: config.color }]}
        numberOfLines={1}
      >
        {BranchLocationLabel[location]}
      </ThemedText>
    </View>
  );
}

function getLocationBadgeConfig(location: BranchLocation) {
  switch (location) {
    case 'OUTDOOR':
      return {
        backgroundColor: Colors.light.successSoft,
        color: Colors.light.success,
        icon: <Sun />,
      };
    case 'ONLINE':
      return {
        backgroundColor: Colors.light.primarySoft,
        color: Colors.light.primary,
        icon: <Globe />,
      };
    case 'INDOOR':
    default:
      return {
        backgroundColor: Colors.light.infoSoft,
        color: Colors.light.info,
        icon: <Home />,
      };
  }
}

/**
 * Card row displaying a branch's name, location badge, address, and hotline.
 */
export function BranchListCard({ branch, onPress }: BranchListCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Xem chi tiết ${branch.name}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        activeEffect(pressed, 'pressedHighlight'),
      ]}
    >
      <View style={styles.content}>
        <View style={styles.titleRow}>
          <ThemedText type="subtitle" style={styles.title} numberOfLines={1}>
            {branch.name}
          </ThemedText>
          <LocationPill location={branch.branchLocation} />
        </View>

        <View style={styles.metaRow}>
          <AppIcon
            icon={<Location />}
            size={16}
            color={Colors.light.textSecondary}
          />
          <ThemedText type="bodySmall" style={styles.metaText} numberOfLines={2}>
            {branch.address}
          </ThemedText>
        </View>

        <View style={styles.metaRow}>
          <AppIcon
            icon={<Call />}
            size={16}
            color={Colors.light.textSecondary}
          />
          <ThemedText type="bodySmall" style={styles.metaText} numberOfLines={1}>
            {branch.hotline}
          </ThemedText>
        </View>
      </View>

      <AppIcon
        icon={<ChevronRight />}
        size={18}
        color={Colors.light.textSecondary}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: radii.md,
    backgroundColor: Colors.light.surface,
    ...effects.soft,
  },
  content: {
    flex: 1,
    gap: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.light.text,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metaText: {
    flex: 1,
    color: Colors.light.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
});
