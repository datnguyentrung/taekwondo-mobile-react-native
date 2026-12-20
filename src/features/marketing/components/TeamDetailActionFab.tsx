import { useMemo } from "react";
import {
  MinusCircle,
  NoteText,
  Ranking,
  Setting,
  Trash,
  Trophy,
} from "reicon-react-native";

import {
  FloatingActionButton,
  type FloatingActionMenuItem,
} from "@/shared/ui/FloatingActionButton";

export type TeamDetailActionId =
  | "edit_info"
  | "setup_kpi"
  | "view_report"
  | "toggle_status"
  | "delete_team";

export function TeamDetailActionFab({
  isActive,
  onSelectAction,
}: {
  isActive: boolean;
  onSelectAction: (action: TeamDetailActionId) => void;
}) {
  const actions = useMemo<FloatingActionMenuItem[]>(
    () => [
      {
        id: "edit_info",
        label: "Chỉnh sửa thông tin nhóm",
        icon: <NoteText />,
        requiresNetwork: true,
        onPress: () => onSelectAction("edit_info"),
      },
      {
        id: "setup_kpi",
        label: "Thiết lập KPI",
        icon: <Trophy />,
        requiresNetwork: true,
        onPress: () => onSelectAction("setup_kpi"),
      },
      {
        id: "view_report",
        label: "Xem báo cáo hiệu suất nhóm",
        icon: <Ranking />,
        onPress: () => onSelectAction("view_report"),
      },
      {
        id: "toggle_status",
        label: isActive ? "Tạm ngừng hoạt động" : "Kích hoạt lại nhóm",
        icon: <MinusCircle />,
        requiresNetwork: true,
        onPress: () => onSelectAction("toggle_status"),
      },
      {
        id: "delete_team",
        label: "Xóa nhóm",
        icon: <Trash />,
        requiresNetwork: true,
        destructive: true,
        onPress: () => onSelectAction("delete_team"),
      },
    ],
    [isActive, onSelectAction],
  );

  return (
    <FloatingActionButton
      icon={<Setting />}
      accessibilityLabel="Thao tác nhóm"
      closeAccessibilityLabel="Đóng menu thao tác nhóm"
      actions={actions}
    />
  );
}
