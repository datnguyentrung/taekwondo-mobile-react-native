import { render } from '@testing-library/react-native';
import { ContentGrowthLineChart, EnrollmentTrendLineChart, StaffMonthlyBarChart, ChannelViewsTrendChart } from './MarketingCharts';
jest.mock('react-native-svg', () => {
  const { View, Text } = jest.requireActual('react-native');
  const React = jest.requireActual('react');
  const shape = (name: string) => {
    const Shape = (props: Record<string, unknown>) => React.createElement(name === 'text' ? Text : View, { ...props, testID: `svg-${name}` });
    Shape.displayName = name;
    return Shape;
  };
  return { __esModule: true, default: shape('root'), Circle: shape('circle'),
    Line: shape('line'), Polyline: shape('polyline'), Rect: shape('rect'), Text: shape('text') };
});

const series = (views: (number | null)[]) => views.map((views, i) => ({ date: `day-${i}`, views }));

it('plots 0 → 3 → 11 against the same 0–15 scale as the labels and grid', async () => {
  const view = await render(<ContentGrowthLineChart data={series([0, 3, 11])} />);
  const labels = view.getAllByTestId('svg-text').slice(0, 4);
  expect(labels.map(label => label.props.children)).toEqual(['0', '5', '10', '15']);
  const grid = view.getAllByTestId('svg-line');
  const dots = view.getAllByTestId('svg-circle');
  expect(dots).toHaveLength(3);
  expect(dots[0].props.cy).toBe(grid[0].props.y1);
  const bottom = grid[0].props.y1;
  const top = grid[3].props.y1;
  expect(dots[1].props.cy).toBeCloseTo(bottom - (3 / 15) * (bottom - top));
  expect(dots[2].props.cy).toBeCloseTo(bottom - (11 / 15) * (bottom - top));
  expect(view.getByTestId('svg-polyline').props.points).toBe(
    dots.map(dot => `${dot.props.cx},${dot.props.cy}`).join(' '));
  await view.unmount();
});

it('shows no-data text when every point is invalid', async () => {
  const view = await render(<ContentGrowthLineChart data={series([null, -1, NaN, Infinity])} />);
  expect(view.getByText('Chưa có dữ liệu lượt xem.')).toBeTruthy();
  expect(view.queryAllByTestId('svg-circle')).toHaveLength(0);
  await view.unmount();
});

it('renders a single valid point without a line or synthetic zero points', async () => {
  const view = await render(<ContentGrowthLineChart data={series([null, 11, -1])} />);
  expect(view.getAllByTestId('svg-circle')).toHaveLength(1);
  expect(view.queryAllByTestId('svg-polyline')).toHaveLength(0);
  await view.unmount();
});

it('reserves more label width for large counts', async () => {
  const view = await render(<ContentGrowthLineChart data={series([11])} />);
  const smallX = view.getAllByTestId('svg-line')[0].props.x1;
  await view.rerender(<ContentGrowthLineChart data={series([1000000])} />);
  expect(view.getAllByTestId('svg-line')[0].props.x1).toBeGreaterThan(smallX);
  expect(view.getAllByTestId('svg-text').map(label => label.props.children)).toContain('1.500.000');
  await view.unmount();
});

it('scales enrollment using the largest value across every series', async () => {
  const view = await render(<EnrollmentTrendLineChart data={[
    { label: 'a', enrolled: 3, trial: 1, paid: 0 },
    { label: 'b', enrolled: 11, trial: 110, paid: 2 },
  ]} />);
  expect(view.getAllByTestId('svg-text').slice(0, 4).map(n => n.props.children)).toEqual(['0', '50', '100', '150']);
  expect(view.getAllByTestId('svg-circle')).toHaveLength(6);
  await view.unmount();
});

it('breaks only an invalid enrollment series and draws a single point without a line', async () => {
  const view = await render(<EnrollmentTrendLineChart data={[
    { label: 'a', enrolled: 3, trial: 1, paid: 0 },
    { label: 'b', enrolled: NaN, trial: 2, paid: 0 },
    { label: 'c', enrolled: 11, trial: 3, paid: 1 },
  ]} />);
  expect(view.getAllByTestId('svg-circle')).toHaveLength(8);
  expect(view.getAllByTestId('svg-polyline')).toHaveLength(2);
  await view.rerender(<EnrollmentTrendLineChart data={[{ label: 'a', enrolled: 11, trial: -1, paid: Infinity }]} />);
  expect(view.getAllByTestId('svg-circle')).toHaveLength(1);
  expect(view.queryAllByTestId('svg-polyline')).toHaveLength(0);
  await view.unmount();
});

it('scales staff bars above the old cap and gives zero a zero height', async () => {
  const view = await render(<StaffMonthlyBarChart data={[{ month: 'a', paidCount: 0 }, { month: 'b', paidCount: 110 }]} />);
  expect(view.getAllByTestId('svg-text').slice(0, 4).map(n => n.props.children)).toEqual(['0', '50', '100', '150']);
  const bars = view.getAllByTestId('svg-rect');
  expect(bars[0].props.height).toBe(0);
  expect(bars[1].props.height).toBeCloseTo(140 * 110 / 150);
  await view.unmount();
});

it('scales channel views below the old 6000 floor and formats large labels', async () => {
  const view = await render(<ChannelViewsTrendChart data={[{ label: 'a', views: 3 }, { label: 'b', views: 11 }]} />);
  expect(view.getAllByTestId('svg-text').slice(0, 4).map(n => n.props.children)).toEqual(['0', '5', '10', '15']);
  await view.rerender(<ChannelViewsTrendChart data={[{ label: 'a', views: 30000 }]} />);
  expect(view.getAllByTestId('svg-text').slice(0, 5).map(n => n.props.children)).toEqual(['0', '10.000', '20.000', '30.000', '40.000']);
  expect(view.queryAllByTestId('svg-polyline')).toHaveLength(0);
  await view.unmount();
});

it('shows empty states instead of drawing axes for missing datasets', async () => {
  const view = await render(<EnrollmentTrendLineChart data={[]} />);
  expect(view.getByText('Chưa có dữ liệu tuyển sinh.')).toBeTruthy();
  await view.rerender(<StaffMonthlyBarChart data={[{ month: 'a', paidCount: NaN }]} />);
  expect(view.getByText('Chưa có dữ liệu đóng phí theo tháng.')).toBeTruthy();
  await view.rerender(<ChannelViewsTrendChart data={[{ label: 'a', views: -1 }]} />);
  expect(view.getByText('Chưa có dữ liệu lượt xem trong khoảng thời gian này.')).toBeTruthy();
  expect(view.queryAllByTestId('svg-line')).toHaveLength(0);
  await view.unmount();
});
