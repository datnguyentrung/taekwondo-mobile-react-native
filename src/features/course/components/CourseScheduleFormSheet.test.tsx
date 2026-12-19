import React from "react";
import { fireEvent, render } from "@testing-library/react-native";

import { CourseScheduleFormSheet } from "./CourseScheduleFormSheet";

const mockPolicy = { data: { requiresEffectiveDate: false, enrollmentCount: 0, bookingCount: 0, suggestedEffectiveFrom: "2099-01-05" }, isPending: false, isError: false };

/* eslint-disable @typescript-eslint/no-require-imports */
jest.mock("@/features/authorization/hooks/useAccess", () => ({
  useCan: () => true,
}));

jest.mock("@/features/course/queries/courseCatalogQueries", () => ({
  useCourseCreateOptions: () => ({ data: { content: [] } }),
  useCourseScheduleTypeChangePolicy: () => mockPolicy,
}));

jest.mock("@/shared/ui/BottomSheetWindow", () => ({
  BottomSheetWindow: ({
    visible,
    children,
    footer,
  }: {
    visible: boolean;
    children: React.ReactNode;
    footer?: React.ReactNode;
  }) => {
    const { View } = require("react-native");
    return visible ? <View>{children}{footer}</View> : null;
  },
}));

jest.mock("@/shared/ui/FloatingActionBar", () => ({
  FloatingActionBar: ({ actions }: { actions: { accessibilityLabel?: string; label: string; onPress?: () => void }[] }) => {
    const { Text, View, Pressable } = require("react-native");
    return (
      <View testID="sheet-footer-actions">
        {actions.map((action) => (
          <Pressable key={action.label} accessibilityLabel={action.label} onPress={action.onPress}><Text>{action.label}</Text></Pressable>
        ))}
      </View>
    );
  },
}));

jest.mock("@/shared/ui/admin/AdministrationPrimitives", () => ({
  AdminChip: ({ label, onPress }: { label: string; onPress?: () => void }) => {
    const { Pressable, Text } = require("react-native");
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}>
        <Text>{label}</Text>
      </Pressable>
    );
  },
  AdminEmptyState: () => null,
  AdminField: ({ label, ...props }: any) => {
    const { TextInput } = require("react-native");
    return <TextInput accessibilityLabel={label} {...props} />;
  },
  AdminLoadingState: () => null,
  AdminPickerField: () => null,
}));

jest.mock("@/shared/ui/PickerPopover", () => ({
  PickerPopover: () => null,
}));

jest.mock("@/shared/ui/ThemedText", () => ({
  ThemedText: ({ children }: { children: React.ReactNode }) => {
    const { Text } = require("react-native");
    return <Text>{children}</Text>;
  },
}));

jest.mock("@/features/course/components/CourseScheduleStaffAssignmentsSection", () => ({
  CourseScheduleStaffAssignmentsSection: ({
    onFooterActionsChange,
  }: {
    onFooterActionsChange: (actions: { accessibilityLabel?: string; label: string }[]) => void;
  }) => {
    const { Pressable, Text, View } = require("react-native");
    return (
      <View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Mở form phân công"
          onPress={() => onFooterActionsChange([{ label: "Thêm phân công", accessibilityLabel: "Thêm phân công" }])}
        >
          <Text>Mở form phân công</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Đóng form phân công"
          onPress={() => onFooterActionsChange([])}
        >
          <Text>Đóng form phân công</Text>
        </Pressable>
      </View>
    );
  },
}));
/* eslint-enable @typescript-eslint/no-require-imports */

describe("CourseScheduleFormSheet", () => {
  beforeEach(() => { mockPolicy.data.requiresEffectiveDate = false; mockPolicy.isError = false; });
  const schedule = { courseScheduleId: 'schedule-1', branchId: 1, weekday: 'MONDAY' as const, startTime: '18:00', endTime: '19:30', branchName: 'Cơ sở 1', staffAssignments: [], startDate: '2026-01-01', endDate: null, status: 'ACTIVE' as const, sessionType: 'STANDARD' as const };
  it('submits an immediate type change without an effective date for an unused schedule', async () => {
    const submit = jest.fn();
    const view = await render(<CourseScheduleFormSheet visible mode="edit" schedule={schedule} onClose={jest.fn()} onSubmit={submit} />);
    await fireEvent.press(view.getByLabelText('Bắt buộc'));
    await fireEvent.press(view.getByLabelText('Lưu'));
    expect(submit).toHaveBeenCalledWith({ branchId: 1, weekday: 'MONDAY', startTime: '18:00', endTime: '19:30', startDate: '2026-01-01', endDate: null, status: 'ACTIVE', sessionType: 'REQUIRED' });
  });
  it('submits the suggested effective date for an in-use schedule', async () => {
    mockPolicy.data.requiresEffectiveDate = true;
    const submit = jest.fn();
    const view = await render(<CourseScheduleFormSheet visible mode="edit" schedule={schedule} onClose={jest.fn()} onSubmit={submit} />);
    await fireEvent.press(view.getByLabelText('Bắt buộc'));
    await fireEvent.press(view.getByLabelText('Lưu'));
    expect(submit).toHaveBeenCalledWith(expect.objectContaining({ sessionType: 'REQUIRED', effectiveFrom: '2099-01-05' }));
  });
  it('rejects a midweek effective date', async () => {
    mockPolicy.data.requiresEffectiveDate = true;
    const submit = jest.fn();
    const view = await render(<CourseScheduleFormSheet visible mode="edit" schedule={schedule} onClose={jest.fn()} onSubmit={submit} />);
    await fireEvent.press(view.getByLabelText('Bắt buộc'));
    await fireEvent.changeText(view.getByLabelText('Ngày hiệu lực *'), '2099-01-06');
    await fireEvent.press(view.getByLabelText('Lưu'));
    expect(submit).not.toHaveBeenCalled();
    expect(view.getByText('Chọn thứ Hai trong tương lai, sau ngày bắt đầu lịch.')).toBeTruthy();
  });
  it('keeps REQUIRED when reactivating a schedule', async () => {
    const submit = jest.fn();
    const view = await render(<CourseScheduleFormSheet visible mode="edit" schedule={{...schedule, status:'INACTIVE', sessionType:'REQUIRED'}} onClose={jest.fn()} onSubmit={submit} />);
    await fireEvent.press(view.getByLabelText('Hoạt động'));
    await fireEvent.press(view.getByLabelText('Lưu'));
    expect(submit).toHaveBeenCalledWith(expect.objectContaining({ status:'ACTIVE', sessionType:'REQUIRED' }));
  });
  it("shows staff footer actions only while editing an assignment", async () => {
    const screen = await render(
      <CourseScheduleFormSheet
        visible
        mode="edit"
        courseId="course-1"
        schedule={{
          courseScheduleId: "course-schedule-1",
          branchId: 1,
          weekday: "MONDAY",
          startTime: "18:00",
          endTime: "19:30",
          branchName: "Cơ sở chính",
          staffAssignments: [],
          startDate: "2026-01-01",
          endDate: null,
          status: "ACTIVE",
        }}
        onClose={jest.fn()}
        onSubmit={jest.fn()}
      />,
    );

    await fireEvent.press(screen.getByLabelText("Nhân sự phụ trách"));
    expect(screen.queryByTestId("sheet-footer-actions")).toBeNull();

    await fireEvent.press(screen.getByLabelText("Mở form phân công"));
    expect(screen.getByTestId("sheet-footer-actions")).toBeTruthy();
    expect(screen.getByText("Thêm phân công")).toBeTruthy();

    await fireEvent.press(screen.getByLabelText("Đóng form phân công"));
    expect(screen.queryByTestId("sheet-footer-actions")).toBeNull();
  });
});
