import React, { useMemo } from 'react';
import { css } from '@emotion/css';
import { GrafanaTheme2, PanelProps } from '@grafana/data';
import { useStyles2 } from '@grafana/ui';
import { DEFAULT_PANEL_OPTIONS, JalaliPanelOptions } from '../types';
import { resolveEffectiveTimeZone } from '../utils/jalali';
import { JalaliRangePicker } from './JalaliRangePicker';
import { JalaliTableView } from './JalaliTableView';
import { JalaliTimeSeriesView } from './JalaliTimeSeriesView';

export const JalaliPanel: React.FC<PanelProps<JalaliPanelOptions>> = ({
  options,
  data,
  width,
  height,
  timeZone,
  timeRange,
  onChangeTimeRange,
}) => {
  const styles = useStyles2(getStyles);
  const mergedOptions: JalaliPanelOptions = { ...DEFAULT_PANEL_OPTIONS, ...options };

  const effectiveTimeZone = useMemo(
    () => resolveEffectiveTimeZone(mergedOptions.timeZoneOverride, timeZone),
    [mergedOptions.timeZoneOverride, timeZone]
  );

  return (
    <div className={styles.root} style={{ width, height }} dir="rtl" lang="fa">
      {mergedOptions.viewMode === 'picker' && (
        <JalaliRangePicker
          options={mergedOptions}
          timeRange={timeRange}
          effectiveTimeZone={effectiveTimeZone}
          onChangeTimeRange={onChangeTimeRange}
        />
      )}
      {mergedOptions.viewMode === 'table' && (
        <JalaliTableView
          frames={data.series}
          options={mergedOptions}
          effectiveTimeZone={effectiveTimeZone}
        />
      )}
      {mergedOptions.viewMode === 'timeseries' && (
        <JalaliTimeSeriesView
          frames={data.series}
          width={width}
          height={height}
          options={mergedOptions}
          effectiveTimeZone={effectiveTimeZone}
          onChangeTimeRange={onChangeTimeRange}
        />
      )}
    </div>
  );
};

const getStyles = (theme: GrafanaTheme2) => ({
  root: css`
    direction: rtl;
    text-align: right;
    font-family: Vazirmatn, 'IRANSans', ${theme.typography.fontFamily};
    color: ${theme.colors.text.primary};
    padding: ${theme.spacing(1)};
    box-sizing: border-box;
    overflow: hidden;
  `,
});
