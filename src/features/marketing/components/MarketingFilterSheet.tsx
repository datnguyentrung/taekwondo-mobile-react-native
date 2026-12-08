import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import type { ReactNode } from 'react';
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
  children,
  overlay,
}: {
  visible: boolean;
  title: string;
  groups: readonly MultiSelectFilterGroup[];
  canApply?: boolean;
  onReset: () => void;
  onApply: () => void;
  onClose: () => void;
  children?: ReactNode;
  overlay?: ReactNode;
}) {
  return (
    <BottomSheetWindow
      visible={visible}
      title={title}
      accessibilityLabel={title}
      backdropAccessibilityLabel={`Đóng ${title.toLowerCase()}`}
      onClose={onClose}
      overlay={overlay}
      footer={
        <FilterSheetActions
          canApply={canApply}
          onReset={onReset}
          onApply={onApply}
        />
      }
    >
      <MultiSelectFilterContent groups={groups} />
      {children}
    </BottomSheetWindow>
  );
}
