import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";

import type { FloatingActionPlacement } from "@/shared/ui/FloatingActionBar";

export type StepFlowStep = {
  /** Định danh duy nhất của bước. */
  key: string;
  /** Nhãn hiển thị dưới vòng tròn số thứ tự. */
  label: string;
  /** Nội dung ReactNode hiển thị khi bước này đang active. */
  content: ReactNode;
  /** Cho phép bấm Tiếp theo / Lưu ở bước này (mặc định true). */
  canProceed?: boolean;
  /**
   * Giá trị đại diện cho phiên bản dữ liệu của bước này (ví dụ hash/counter/JSON).
   * Khi người dùng quay lại bước này và revisionKey thay đổi, các bước phía sau sẽ tự reset màu về default.
   */
  revisionKey?: string | number | boolean | null;
  /** Validate đồng bộ hoặc bất đồng bộ trước khi chuyển sang bước tiếp theo (hoặc mở xác nhận ở bước cuối). */
  onBeforeNext?: () => boolean | Promise<boolean>;
};

export type StepFlowConfirmConfig = {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmVariant?: "primary" | "danger";
  headerIcon?: ReactNode;
  /** Nội dung tùy chỉnh hiển thị thêm bên trong ConfirmationDialog (ví dụ bảng tóm tắt). */
  content?: ReactNode;
};

export type StepIndicatorState = "active" | "completed" | "default";

export type StepIndicatorItem = {
  key: string;
  label: string;
};

export type StepIndicatorProps = {
  steps: StepIndicatorItem[];
  currentStep: number;
  /** Bước xa nhất đã đạt tới (dùng để giữ màu đã đi qua khi quay lại mà chưa sửa dữ liệu). */
  furthestStep?: number;
  /** Cho phép chạm vào các bước đã đi qua để quay lại nhanh (mặc định true). */
  allowStepPressBack?: boolean;
  onStepPress?: (stepIndex: number) => void;
  style?: StyleProp<ViewStyle>;
};

export type StepFlowProps = {
  steps: StepFlowStep[];
  /** Controlled step index (0-based). Bỏ qua nếu muốn component tự quản lý state. */
  currentStep?: number;
  /** Bước khởi đầu khi dùng uncontrolled (mặc định 0). */
  defaultStep?: number;
  onStepChange?: (stepIndex: number) => void;
  /** Cho phép chạm vào bước trước trên thanh stepper để quay lại nhanh (mặc định true). */
  allowStepPressBack?: boolean;
  /** Hàm gọi API khi người dùng xác nhận Lưu ở bước cuối. */
  onSubmit: () => Promise<void> | void;
  /** Callback gọi sau khi onSubmit thành công và dialog đã đóng. */
  onSubmitSuccess?: () => void;
  /** Callback gọi khi onSubmit ném lỗi (dialog vẫn giữ mở để thử lại hoặc bấm Hủy sửa form). */
  onSubmitError?: (error: unknown) => void;
  /** Tùy chỉnh cách trích xuất thông báo lỗi hiển thị trong ConfirmationDialog. */
  getErrorMessage?: (error: unknown) => string;
  /** Cấu hình cho ConfirmationDialog khi nhấn Lưu. */
  confirmDialog: StepFlowConfirmConfig;
  nextLabel?: string;
  backLabel?: string;
  submitLabel?: string;
  /** Placement cho FloatingActionBar (mặc định "inline" để tương thích mọi layout). */
  actionBarPlacement?: FloatingActionPlacement;
  /** Presentation cho ConfirmationDialog (mặc định "modal"; dùng "inline" khi nằm trong BottomSheetWindow). */
  confirmationPresentation?: "modal" | "inline";
  /** Trạng thái submitting từ bên ngoài (vd: mutation.isPending). */
  submitting?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  indicatorStyle?: StyleProp<ViewStyle>;
  actionBarContainerStyle?: StyleProp<ViewStyle>;
};
