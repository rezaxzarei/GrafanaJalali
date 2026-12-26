import React, { useMemo, useState } from 'react';
import { css } from '@emotion/css';
import { DataFrame, Field, FieldType, formattedValueToString, GrafanaTheme2 } from '@grafana/data';
import { Button, useStyles2 } from '@grafana/ui';
import { JalaliPanelOptions } from '../types';
import { applyDigits, formatEpochMsToGregorian, formatEpochMsToJalali } from '../utils/jalali';

interface JalaliTableViewProps {
  frames: DataFrame[];
  options: JalaliPanelOptions;
  effectiveTimeZone: string;
}

function toEpochMs(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) {
    return val;
  }
  if (typeof val === 'string') {
    const parsed = Date.parse(val);
    return Number.isNaN(parsed) ? null : parsed;
  }
  return null;
}

export const JalaliTableView: React.FC<JalaliTableViewProps> = ({ frames, options, effectiveTimeZone }) => {
  const styles = useStyles2(getStyles);
  const [frameIdx, setFrameIdx] = useState(0);
  const [sortCol, setSortCol] = useState<number | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(0);

  const safeFrameIdx = frameIdx < frames.length ? frameIdx : 0;
  const frame = frames[safeFrameIdx];

  const pageSize = Math.min(500, Math.max(5, Math.trunc(Number(options.pageSize)) || 25));

  const sortedRowIndices = useMemo(() => {
    if (!frame || frame.length === 0) {
      return [];
    }
    const indices = Array.from({ length: frame.length }, (_, i) => i);
    if (sortCol === null || !frame.fields[sortCol]) {
      return indices;
    }
    const field = frame.fields[sortCol];
    indices.sort((a, b) => {
      const va = field.values[a];
      const vb = field.values[b];
      if (va == null && vb == null) {
        return 0;
      }
      if (va == null) {
        return 1;
      }
      if (vb == null) {
        return -1;
      }
      let cmp = 0;
      if (typeof va === 'number' && typeof vb === 'number') {
        cmp = va - vb;
      } else {
        cmp = String(va).localeCompare(String(vb));
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return indices;
  }, [frame, sortCol, sortDir]);

  if (!frame || frame.fields.length === 0) {
    return <div className={styles.empty}>داده‌ای برای نمایش در جدول وجود ندارد.</div>;
  }

  const totalPages = Math.max(1, Math.ceil(sortedRowIndices.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const pageIndices = sortedRowIndices.slice(safePage * pageSize, (safePage + 1) * pageSize);

  const handleSort = (colIdx: number) => {
    if (sortCol === colIdx) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortCol(colIdx);
      setSortDir('desc');
    }
    setPage(0);
  };

  const renderCell = (field: Field, rawVal: unknown) => {
    if (rawVal === null || rawVal === undefined) {
      return { text: '—', title: undefined, isTime: false };
    }

    if (field.type === FieldType.time) {
      const epochMs = toEpochMs(rawVal);
      if (epochMs !== null) {
        const jalaliStr = formatEpochMsToJalali(epochMs, {
          timeZone: effectiveTimeZone,
          dateFormat: options.dateFormat,
          digits: options.digits,
          includeTime: true,
          includeSeconds: options.showSeconds,
        });
        const gregStr = options.showGregorianTooltip
          ? `Gregorian: ${formatEpochMsToGregorian(epochMs, effectiveTimeZone, options.showSeconds)}`
          : undefined;
        return { text: jalaliStr, title: gregStr, isTime: true };
      }
    }

    if (field.display) {
      const formatted = formattedValueToString(field.display(rawVal));
      return { text: applyDigits(formatted, options.digits), title: undefined, isTime: false };
    }

    return { text: applyDigits(String(rawVal), options.digits), title: undefined, isTime: false };
  };

  return (
    <div className={styles.wrapper}>
      {frames.length > 1 && (
        <div className={styles.frameSelector}>
          <span>مجموعه داده:</span>
          <select
            className={styles.select}
            value={safeFrameIdx}
            onChange={(e) => {
              setFrameIdx(Number(e.target.value));
              setPage(0);
            }}
          >
            {frames.map((f, idx) => (
              <option key={f.refId ?? idx} value={idx}>
                {f.name || f.refId || `سری ${idx + 1}`}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              {frame.fields.map((field, colIdx) => (
                <th key={`${field.name}-${colIdx}`} onClick={() => handleSort(colIdx)} className={styles.th}>
                  <span>{field.config.displayName || field.name}</span>
                  {sortCol === colIdx && <span className={styles.sortIcon}>{sortDir === 'asc' ? ' ▲' : ' ▼'}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageIndices.map((rowIdx) => (
              <tr key={rowIdx}>
                {frame.fields.map((field, colIdx) => {
                  const cell = renderCell(field, field.values[rowIdx]);
                  return (
                    <td
                      key={`${rowIdx}-${colIdx}`}
                      title={cell.title}
                      className={cell.isTime ? styles.timeCell : styles.cell}
                    >
                      {cell.text}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={styles.footer}>
        <span>
          صفحه {applyDigits(String(safePage + 1), options.digits)} از {applyDigits(String(totalPages), options.digits)} (
          {applyDigits(String(sortedRowIndices.length), options.digits)} ردیف)
        </span>
        <div className={styles.pagerBtns}>
          <Button size="sm" variant="secondary" disabled={safePage === 0} onClick={() => setPage((p) => p - 1)}>
            قبلی
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={safePage >= totalPages - 1}
            onClick={() => setPage((p) => p + 1)}
          >
            بعدی
          </Button>
        </div>
      </div>
    </div>
  );
};

const getStyles = (theme: GrafanaTheme2) => ({
  wrapper: css`
    display: flex;
    flex-direction: column;
    height: 100%;
    gap: ${theme.spacing(1)};
  `,
  empty: css`
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    color: ${theme.colors.text.secondary};
  `,
  frameSelector: css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing(1)};
    font-size: ${theme.typography.bodySmall.fontSize};
  `,
  select: css`
    padding: 3px 8px;
    border-radius: ${theme.shape.radius.default};
    border: 1px solid ${theme.colors.border.medium};
    background: ${theme.colors.background.secondary};
    color: ${theme.colors.text.primary};
  `,
  tableScroll: css`
    flex: 1;
    overflow: auto;
    border: 1px solid ${theme.colors.border.weak};
    border-radius: ${theme.shape.radius.default};
  `,
  table: css`
    width: 100%;
    border-collapse: collapse;
    font-size: ${theme.typography.bodySmall.fontSize};
    tbody tr:nth-child(even) {
      background: ${theme.colors.background.secondary};
    }
    tbody tr:hover {
      background: ${theme.colors.action.hover};
    }
  `,
  th: css`
    position: sticky;
    top: 0;
    z-index: 1;
    padding: 8px 10px;
    text-align: right;
    cursor: pointer;
    user-select: none;
    white-space: nowrap;
    background: ${theme.colors.background.secondary};
    border-bottom: 1px solid ${theme.colors.border.medium};
    font-weight: 600;
  `,
  sortIcon: css`
    font-size: 10px;
    opacity: 0.75;
  `,
  cell: css`
    padding: 6px 10px;
    border-bottom: 1px solid ${theme.colors.border.weak};
  `,
  timeCell: css`
    padding: 6px 10px;
    border-bottom: 1px solid ${theme.colors.border.weak};
    white-space: nowrap;
    unicode-bidi: isolate;
    font-weight: 500;
  `,
  footer: css`
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: ${theme.typography.bodySmall.fontSize};
    color: ${theme.colors.text.secondary};
  `,
  pagerBtns: css`
    display: flex;
    gap: ${theme.spacing(1)};
  `,
});
