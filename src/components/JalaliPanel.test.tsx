import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { dateTime, FieldType, LoadingState, PanelProps, toDataFrame } from '@grafana/data';
import { DEFAULT_PANEL_OPTIONS, JalaliPanelOptions } from '../types';
import { JalaliPanel } from './JalaliPanel';

function makeBaseProps(overrides: Partial<PanelProps<JalaliPanelOptions>> = {}): PanelProps<JalaliPanelOptions> {
  const from = dateTime(Date.parse('2025-03-21T00:00:00+03:30'));
  const to = dateTime(Date.parse('2025-03-21T12:00:00+03:30'));

  return {
    id: 1,
    data: {
      state: LoadingState.Done,
      series: [],
      timeRange: { from, to, raw: { from, to } },
    },
    timeRange: { from, to, raw: { from, to } },
    timeZone: 'Asia/Tehran',
    options: { ...DEFAULT_PANEL_OPTIONS },
    onOptionsChange: jest.fn(),
    renderCounter: 0,
    transparent: false,
    width: 600,
    height: 400,
    fieldConfig: { defaults: {}, overrides: [] },
    onFieldConfigChange: jest.fn(),
    replaceVariables: (s: string) => s,
    eventBus: { subscribe: jest.fn(), publish: jest.fn(), getStream: jest.fn(), newScopedBus: jest.fn(), removeAllListeners: jest.fn() } as unknown as PanelProps['eventBus'],
    onChangeTimeRange: jest.fn(),
    title: 'Jalali Panel',
    ...overrides,
  };
}

describe('JalaliPanel component', () => {
  test('renders Jalali Range Picker mode and triggers onChangeTimeRange on quick range click', () => {
    const onChangeTimeRange = jest.fn();
    const props = makeBaseProps({
      options: { ...DEFAULT_PANEL_OPTIONS, viewMode: 'picker', digits: 'latn' },
      onChangeTimeRange,
    });

    render(<JalaliPanel {...props} />);

    expect(screen.getByText(/1404\/01\/01 00:00:00/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'امروز' }));
    expect(onChangeTimeRange).toHaveBeenCalledTimes(1);
    const arg = onChangeTimeRange.mock.calls[0][0];
    expect(typeof arg.from).toBe('number');
    expect(typeof arg.to).toBe('number');
    expect(arg.from).toBeLessThanOrEqual(arg.to);
  });

  test('renders Jalali Table mode and formats FieldType.time column in Jalali', () => {
    const frame = toDataFrame({
      name: 'metrics',
      fields: [
        { name: 'Time', type: FieldType.time, values: [Date.parse('2025-03-21T09:05:07+03:30')] },
        { name: 'CPU', type: FieldType.number, values: [42] },
      ],
    });

    const props = makeBaseProps({
      options: { ...DEFAULT_PANEL_OPTIONS, viewMode: 'table', dateFormat: 'D MMMM YYYY', digits: 'fa' },
      data: {
        state: LoadingState.Done,
        series: [frame],
        timeRange: makeBaseProps().timeRange,
      },
    });

    render(<JalaliPanel {...props} />);
    expect(screen.getByText('۱ فروردین ۱۴۰۴ ۰۹:۰۵:۰۷')).toBeInTheDocument();
    expect(screen.getByText('۴۲')).toBeInTheDocument();
  });
});
