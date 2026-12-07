import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import {
  FilterSheetActions,
  MultiSelectFilterContent,
  type MultiSelectFilterGroup,
} from "@/shared/ui/MultiSelectFilterContent";

export function MarketingFilterSheet({
  visible,
  title,
  groups,
  canApply = true,
  onReset,
  onApply,
  onClose,
}: {
  visible: boolean;
  title: string;
  groups: readonly MultiSelectFilterGroup[];
  canApply?: boolean;
  onReset: () => void;
  onApply: () => void;
  onClose: () => void;
}) {
  return (
    <BottomSheetWindow
      visible={visible}
      title={title}
      accessibilityLabel={title}
      backdropAccessibilityLabel={`Đóng ${title.toLowerCase()}`}
      onClose={onClose}
      footer={
        <FilterSheetActions
          canApply={canApply}
          onReset={onReset}
          onApply={onApply}
        />
      }
    >
      <MultiSelectFilterContent groups={groups} />
    </BottomSheetWindow>
  );
}
