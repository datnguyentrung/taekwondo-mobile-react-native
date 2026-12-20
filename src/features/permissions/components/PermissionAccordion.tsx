import { StyleSheet, View } from "react-native";

import { Accordion } from "@/shared/ui/Accordion";
import { Checkbox } from "@/shared/ui/Checkbox";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors } from "@/theme";

import type { PermissionCatalogItem } from "../api/permission.dto";
import type { PermissionModelGroup } from "../domain/permissionSelection";

export type PermissionAccordionProps = {
  group: PermissionModelGroup;
  selectedSet: ReadonlySet<string>;
  expanded: boolean;
  disabled?: boolean;
  onToggleExpand: () => void;
  onTogglePermission: (item: PermissionCatalogItem) => void;
};

function getCheckboxSubtitle(item: PermissionCatalogItem): string | undefined {
  if (!item.description) return undefined;
  if (item.classification === "SENSITIVE" || item.description !== item.label) {
    return item.description;
  }
  return undefined;
}

export function PermissionAccordion({
  group,
  selectedSet,
  expanded,
  disabled = false,
  onToggleExpand,
  onTogglePermission,
}: PermissionAccordionProps) {
  return (
    <Accordion
      title={group.modelLabel}
      subtitle={group.modelDescription}
      expanded={expanded}
      onToggle={onToggleExpand}
      testID={`permission-accordion-${group.model}`}
      rightAccessory={
        <ThemedText
          type="featureLabel"
          style={[
            styles.counter,
            group.selectedCount > 0 ? styles.counterActive : styles.counterMuted,
          ]}
        >
          {group.selectedCount}/{group.totalCount}
        </ThemedText>
      }
    >
      <View style={styles.items}>
        {group.items.map((item) => (
          <Checkbox
            key={item.code}
            checked={selectedSet.has(item.code)}
            disabled={disabled || !item.assignable}
            label={item.label}
            description={getCheckboxSubtitle(item)}
            onChange={() => onTogglePermission(item)}
            testID={`permission-checkbox-${item.code}`}
          />
        ))}
      </View>
    </Accordion>
  );
}

const styles = StyleSheet.create({
  counter: {
    fontSize: 13,
  },
  counterActive: {
    color: Colors.light.primary,
  },
  counterMuted: {
    color: Colors.light.textSecondary,
  },
  items: {
    gap: 2,
  },
});
