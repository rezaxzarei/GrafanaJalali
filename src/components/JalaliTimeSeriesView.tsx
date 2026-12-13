import React, { useEffect, useMemo, useRef, useState } from 'react';
import { css } from '@emotion/css';
import { AbsoluteTimeRange, DataFrame, FieldType, GrafanaTheme2 } from '@grafana/data';
import { useStyles2, useTheme2 } from '@grafana/ui';
import uPlot from 'uplot';
import 'uplot/dist/uPlot.min.css';
import { JalaliPanelOptions } from '../types';
import {
  applyDigits,
  formatAxisTickJalali,
  formatEpochMsToGregorian,
  formatEpochMsToJalali,
} from '../utils/jalali';

interface JalaliTimeSeriesViewProps {
  frames: DataFrame[];
  width: number;
  height: number;
  options: JalaliPanelOptions;
  effectiveTimeZone: string;
  onChangeTimeRange: (range: AbsoluteTimeRange) => void;
}

interface ExtractedSeries {
  timestampsSec: number[];
  series: Array<{ name: string; color: string; values: Array<number | null> }>;
}

const SERIES_PALETTE = ['green', 'blue', 'orange', 'purple', 'red', 'yellow', 'super-light-blue', 'semi-dark-green'];

function extractSeries(frames: DataFrame[], theme: GrafanaTheme2): ExtractedSeries | null {
  for (const frame of frames) {
    const timeField = frame.fields.find((f) => f.type === FieldType.time);
    const numFields = frame.fields.filter((f) => f.type === FieldType.number);
    if (!timeField || numFields.length === 0 || frame.length === 0) {
      continue;
    }

    const timestampsSec: number[] = [];
    for (let i = 0; i < frame.length; i += 1) {
      const raw = timeField.values[i];
      const ms = typeof raw === 'number' ? raw : Date.parse(String(raw));
      timestampsSec.push(Math.floor(ms / 1000));
    }

    const series = numFields.map((field, idx) => {
      const colorName = SERIES_PALETTE[idx % SERIES_PALETTE.length];
      const color = theme.visualization.getColorByName(colorName);
      const values: Array<number | null> = [];
      for (let i = 0; i < frame.length; i += 1) {
        const v = field.values[i];
        values.push(typeof v === 'number' && Number.isFinite(v) ? v : null);
      }
      return {
        name: field.config.displayName || field.name || `سری ${idx + 1}`,
        color,
        values,
      };
    });

    return { timestampsSec, series };
  }
  return null;
}

export const JalaliTimeSeriesView: React.FC<JalaliTimeSeriesViewProps> = ({
  frames,
  width,
  height,
  options,
  effectiveTimeZone,
  onChangeTimeRange,
}) => {
  const theme = useTheme2();
  const styles = useStyles2(getStyles);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const extracted = useMemo(() => extractSeries(frames, theme), [frames, theme]);

  const chartHeight = Math.max(120, height - (options.showLegend ? 56 : 24));
  const chartWidth = Math.max(200, width - 16);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !extracted || extracted.timestampsSec.length === 0) {
      return;
    }

    const minSec = extracted.timestampsSec[0];
    const maxSec = extracted.timestampsSec[extracted.timestampsSec.length - 1];
    const spanMs = Math.max(1000, (maxSec - minSec) * 1000);

    const data: uPlot.AlignedData = [
      extracted.timestampsSec,
      ...extracted.series.map((s) => s.values),
    ];

    const uplotOpts: uPlot.Options = {
      width: chartWidth,
      height: chartHeight,
      legend: { show: false },
      cursor: {
        drag: { x: true, y: false },
      },
      scales: {
        x: { time: true },
      },
      axes: [
        {
          stroke: theme.colors.text.secondary,
          grid: { stroke: theme.colors.border.weak, width: 1 },
          ticks: { stroke: theme.colors.border.weak, width: 1 },
          space: 95,
          values: (_u, splits) =>
            splits.map((sec) => formatAxisTickJalali(sec * 1000, spanMs, effectiveTimeZone, options.digits)),
        },
        {
          stroke: theme.colors.text.secondary,
          grid: { stroke: theme.colors.border.weak, width: 1 },
          ticks: { stroke: theme.colors.border.weak, width: 1 },
          values: (_u, splits) => splits.map((v) => applyDigits(String(v), options.digits)),
        },
      ],
      series: [
        {},
        ...extracted.series.map((s) => ({
          label: s.name,
          stroke: s.color,
          width: 2,
        })),
      ],
      hooks: {
        setCursor: [
          (u) => {
            const idx = u.cursor.idx;
            setHoverIdx(typeof idx === 'number' ? idx : null);
          },
        ],
        setSelect: [
          (u) => {
            if (u.select.width > 4) {
              const leftSec = u.posToVal(u.select.left, 'x');
              const rightSec = u.posToVal(u.select.left + u.select.width, 'x');
              if (Number.isFinite(leftSec) && Number.isFinite(rightSec) && rightSec > leftSec) {
                onChangeTimeRange({
                  from: Math.round(leftSec * 1000),
                  to: Math.round(rightSec * 1000),
                });
              }
            }
          },
        ],
      },
    };

    const plot = new uPlot(uplotOpts, data, host);

    return () => {
      plot.destroy();
    };
  }, [
    extracted,
    chartWidth,
    chartHeight,
    theme,
    effectiveTimeZone,
    options.digits,
    onChangeTimeRange,
  ]);

  if (!extracted) {
    return <div className={styles.empty}>داده سری زمانی (فیلد Time + عدد) برای رسم نمودار یافت نشد.</div>;
  }

  const hoverTimestampMs =
    hoverIdx !== null && extracted.timestampsSec[hoverIdx] !== undefined
      ? extracted.timestampsSec[hoverIdx] * 1000
      : null;

  return (
    <div className={styles.wrapper}>
      <div className={styles.tooltipBar}>
        {hoverTimestampMs !== null ? (
          <>
            <strong className={styles.tooltipTime}>
              {formatEpochMsToJalali(hoverTimestampMs, {
                timeZone: effectiveTimeZone,
                dateFormat: options.dateFormat,
                digits: options.digits,
                includeTime: true,
                includeSeconds: options.showSeconds,
              })}
            </strong>
            {options.showGregorianTooltip && (
              <span className={styles.tooltipGreg} dir="ltr">
                ({formatEpochMsToGregorian(hoverTimestampMs, effectiveTimeZone, options.showSeconds)})
              </span>
            )}
            {extracted.series.map((s) => {
              const val = hoverIdx !== null ? s.values[hoverIdx] : null;
              return (
                <span key={s.name} className={styles.tooltipItem}>
                  <span className={styles.dot} style={{ background: s.color }} />
                  <span>{s.name}:</span>
                  <strong>{val !== null ? applyDigits(val.toFixed(2), options.digits) : '—'}</strong>
                </span>
              );
            })}
          </>
        ) : (
          <span className={styles.hint}>برای مشاهده مقدار دقیق، موس را روی نمودار حرکت دهید یا برای زوم بکشید.</span>
        )}
      </div>

      <div ref={hostRef} className={styles.chartHost} dir="ltr" />

      {options.showLegend && (
        <div className={styles.legend}>
          {extracted.series.map((s) => (
            <div key={s.name} className={styles.legendItem}>
              <span className={styles.dot} style={{ background: s.color }} />
              <span>{s.name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const getStyles = (theme: GrafanaTheme2) => ({
  wrapper: css`
    display: flex;
    flex-direction: column;
    height: 100%;
    gap: ${theme.spacing(0.5)};
  `,
  empty: css`
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    color: ${theme.colors.text.secondary};
  `,
  tooltipBar: css`
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: ${theme.spacing(1.5)};
    min-height: 22px;
    font-size: ${theme.typography.bodySmall.fontSize};
  `,
  tooltipTime: css`
    unicode-bidi: isolate;
  `,
  tooltipGreg: css`
    font-family: ${theme.typography.fontFamilyMonospace};
    font-size: 11px;
    color: ${theme.colors.text.secondary};
  `,
  tooltipItem: css`
    display: inline-flex;
    align-items: center;
    gap: 4px;
  `,
  hint: css`
    color: ${theme.colors.text.secondary};
    font-size: 11px;
  `,
  chartHost: css`
    flex: 1;
    overflow: hidden;
  `,
  legend: css`
    display: flex;
    flex-wrap: wrap;
    gap: ${theme.spacing(1.5)};
    font-size: ${theme.typography.bodySmall.fontSize};
    padding-top: 2px;
  `,
  legendItem: css`
    display: inline-flex;
    align-items: center;
    gap: 5px;
  `,
  dot: css`
    width: 8px;
    height: 8px;
    border-radius: 50%;
    display: inline-block;
  `,
});
