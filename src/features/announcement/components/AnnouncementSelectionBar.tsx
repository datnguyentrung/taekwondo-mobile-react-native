import { Bullhorn } from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { Colors } from "@/theme";

type AnnouncementSelectionBarProps = {
  selecting: boolean;
  selectedCount: number;
  maxTargets: number;
  /** "lớp", "học viên"... */
  noun: string;
  startLabel: string;
  onStart: () => void;
  onCancel: () => void;
  onSend: () => void;
  /** Extra reasons to disable "Gửi" besides an empty selection. */
  sendDisabled?: boolean;
};

/**
 * Bottom bar for multi-select flows: idle -> "Chọn nhiều … để gửi"; selecting
 * -> "Hủy" + "Gửi thông báo (n/max)". Send is disabled with 0 selected.
 */
export function AnnouncementSelectionBar({
  selecting,
  selectedCount,
  maxTargets,
  noun,
  startLabel,
  onStart,
  onCancel,
  onSend,
  sendDisabled = false,
}: AnnouncementSelectionBarProps) {
  if (!selecting) {
    return (
      <FloatingActionBar
        actions={[
          {
            key: "start-select",
            label: startLabel,
            variant: "outline",
            flex: 1,
            icon: <AppIcon icon={<Bullhorn />} size={20} color={Colors.light.primary} />,
            onPress: onStart,
          },
        ]}
      />
    );
  }
  return (
    <FloatingActionBar
      actions={[
        { key: "cancel-select", label: "Hủy", variant: "outline", flex: 1, onPress: onCancel },
        {
          key: "send-selected",
          label: `Gửi thông báo (${selectedCount}/${maxTargets} ${noun})`,
          accessibilityLabel: `Gửi thông báo tới ${selectedCount} ${noun}`,
          variant: "primary",
          flex: 2,
          disabled: selectedCount === 0 || sendDisabled,
          onPress: onSend,
        },
      ]}
    />
  );
}
