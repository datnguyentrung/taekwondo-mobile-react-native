import { fireEvent, render } from '@testing-library/react-native';

jest.mock('@/shared/ui/BottomSheetWindow', () => ({
  BottomSheetWindow: ({
    visible,
    children,
    footer,
  }: {
    visible: boolean;
    children: React.ReactNode;
    footer?: React.ReactNode;
  }) => {
    const { View } = require('react-native');
    return visible ? <View>{children}{footer}</View> : null;
  },
}));

import {
  CourseCatalogCard,
  SegmentedTabs,
  TransactionCard,
} from './StudentCommercePrimitives';
import { StudentProfileSummaryCard } from '@/features/student/components/StudentProfileSummaryCard';
import { studentCommerceMock } from '../fixtures/studentCommerce.fixtures';

describe('StudentCommercePrimitives', () => {
  it('renders student summary card content', async () => {
    const screen = await render(
      <StudentProfileSummaryCard
        student={{ ...studentCommerceMock.selectedStudent, birthDate: '2012-08-11' }}
      />,
    );

    expect(screen.getByText('Nguyễn Văn An')).toBeTruthy();
    expect(screen.getByText('11/08/2012 · Đai xanh')).toBeTruthy();
    expect(screen.getByText('Đang hoạt động')).toBeTruthy();
  });

  it('renders positive and negative transaction amounts', async () => {
    const screen = await render(
      <>
        <TransactionCard transaction={studentCommerceMock.transactions[0]} />
        <TransactionCard transaction={studentCommerceMock.transactions[1]} />
      </>,
    );

    expect(screen.getByText('+2.000.000đ')).toBeTruthy();
    expect(screen.getByText('-3.000.000đ')).toBeTruthy();
  });

  it('renders one pressable course catalog card without package action', async () => {
    const onPress = jest.fn();
    const screen = await render(
      <CourseCatalogCard course={studentCommerceMock.courses[0]} onPress={onPress} />,
    );

    expect(screen.getByText('Taekwondo Cơ bản')).toBeTruthy();
    expect(screen.getByText('Cơ sở Văn Quán')).toBeTruthy();
    expect(screen.getByText('Thứ 3, 5, 7 · 18:00–19:30')).toBeTruthy();
    expect(screen.queryByText('Xem gói')).toBeNull();

    fireEvent.press(screen.getByLabelText('Xem chi tiết Taekwondo Cơ bản'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('exposes selected state for segmented tabs', async () => {
    const onChange = jest.fn();
    const screen = await render(
      <SegmentedTabs
        value="registration"
        tabs={[
          { value: 'registration', label: 'Đăng ký' },
          { value: 'active', label: 'Đang diễn ra' },
        ]}
        onChange={onChange}
      />,
    );

    fireEvent.press(screen.getByText('Đang diễn ra'));
    expect(onChange).toHaveBeenCalledWith('active');
  });

});
