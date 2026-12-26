import React, { useCallback, useMemo, useState } from 'react';
import { css } from '@emotion/css';
import { AbsoluteTimeRange, GrafanaTheme2, TimeRange } from '@grafana/data';
import { Button, useStyles2 } from '@grafana/ui';
import { JalaliPanelOptions } from '../types';
import {
  applyDigits,
  epochMsToJalaliParts,
  firstWeekdayOfJalaliMonth,
  formatEpochMsToGregorian,
  formatEpochMsToJalali,
  jalaliDateTimeToEpochMs,
  jalaliMonthLength,
  PERSIAN_MONTH_NAMES,
  PERSIAN_WEEKDAY_SHORT,
} from '../utils/jalali';
import { computeJalaliQuickRange, JALALI_QUICK_RANGES, QuickRangeKey } from '../utils/quickRanges';

interface JalaliRangePickerProps {
  options: JalaliPanelOptions;
  timeRange: TimeRange;
  effectiveTimeZone: string;
  onChangeTimeRange: (range: AbsoluteTimeRange) => void;
}

interface EditableDateTime {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

function toEditable(epochMs: number, tz: string): EditableDateTime {
  const p = epochMsToJalaliParts(epochMs, tz);
  return {
    year: p.year,
    month: p.month,
    day: p.day,
    hour: p.hour,
    minute: p.minute,
    second: p.second,
  };
}

export const JalaliRangePicker: React.FC<JalaliRangePickerProps> = ({
  options,
  timeRange,
  effectiveTimeZone,
  onChangeTimeRange,
}) => {
  const styles = useStyles2(getStyles);
  const fromMs = timeRange.from.valueOf();
  const toMs = timeRange.to.valueOf();

  const [activeSide, setActiveSide] = useState<'from' | 'to'>('from');
  const [fromState, setFromState] = useState<EditableDateTime>(() => toEditable(fromMs, effectiveTimeZone));
  const [toState, setToState] = useState<EditableDateTime>(() => toEditable(toMs, effectiveTimeZone));
  const [viewYear, setViewYear] = useState<number>(() => toEditable(fromMs, effectiveTimeZone).year);
  const [viewMonth, setViewMonth] = useState<number>(() => toEditable(fromMs, effectiveTimeZone).month);
  const [showCalendar, setShowCalendar] = useState<boolean>(false);
  const [todayEpochMs, setTodayEpochMs] = useState<number>(() => Date.now());

  const handleToggleCalendar = () => {
    setShowCalendar((prev) => {
      if (!prev) {
        const nextFrom = toEditable(fromMs, effectiveTimeZone);
        const nextTo = toEditable(toMs, effectiveTimeZone);
        setFromState(nextFrom);
        setToState(nextTo);
        setViewYear(nextFrom.year);
        setViewMonth(nextFrom.month);
        setTodayEpochMs(Date.now());
      }
      return !prev;
    });
  };

  const currentRangeDisplay = useMemo(() => {
    const fmtOpts = {
      timeZone: effectiveTimeZone,
      dateFormat: options.dateFormat,
      digits: options.digits,
      includeTime: true,
      includeSeconds: options.showSeconds,
    };
    return {
      fromJalali: formatEpochMsToJalali(fromMs, fmtOpts),
      toJalali: formatEpochMsToJalali(toMs, fmtOpts),
      fromGreg: formatEpochMsToGregorian(fromMs, effectiveTimeZone, options.showSeconds),
      toGreg: formatEpochMsToGregorian(toMs, effectiveTimeZone, options.showSeconds),
    };
  }, [fromMs, toMs, effectiveTimeZone, options.dateFormat, options.digits, options.showSeconds]);

  const draftRange = useMemo(() => {
    const safeFromDay = Math.min(fromState.day, jalaliMonthLength(fromState.year, fromState.month));
    const safeToDay = Math.min(toState.day, jalaliMonthLength(toState.year, toState.month));
    const draftFromMs = jalaliDateTimeToEpochMs(
      fromState.year,
      fromState.month,
      safeFromDay,
      fromState.hour,
      fromState.minute,
      fromState.second,
      effectiveTimeZone
    );
    const draftToMs = jalaliDateTimeToEpochMs(
      toState.year,
      toState.month,
      safeToDay,
      toState.hour,
      toState.minute,
      toState.second,
      effectiveTimeZone
    );
    const isValid = draftFromMs <= draftToMs;
    return {
      from: draftFromMs,
      to: draftToMs,
      isValid,
      fromGreg: formatEpochMsToGregorian(draftFromMs, effectiveTimeZone, true),
      toGreg: formatEpochMsToGregorian(draftToMs, effectiveTimeZone, true),
    };
  }, [fromState, toState, effectiveTimeZone]);

  const handleQuickRange = useCallback(
    (key: QuickRangeKey) => {
      const now = Date.now();
      setTodayEpochMs(now);
      const res = computeJalaliQuickRange(key, now, effectiveTimeZone);
      onChangeTimeRange({ from: res.from, to: res.to });
    },
    [effectiveTimeZone, onChangeTimeRange]
  );

  const handleApply = () => {
    if (!draftRange.isValid) {
      return;
    }
    onChangeTimeRange({ from: draftRange.from, to: draftRange.to });
    setShowCalendar(false);
  };

  const activeDraft = activeSide === 'from' ? fromState : toState;
  const setActiveDraft = activeSide === 'from' ? setFromState : setToState;

  const todayParts = useMemo(
    () => epochMsToJalaliParts(todayEpochMs, effectiveTimeZone),
    [todayEpochMs, effectiveTimeZone]
  );
  const firstWd = firstWeekdayOfJalaliMonth(viewYear, viewMonth, effectiveTimeZone);
  const daysInMonth = jalaliMonthLength(viewYear, viewMonth);

  const shiftMonth = (delta: number) => {
    let m = viewMonth + delta;
    let y = viewYear;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    setViewMonth(m);
    setViewYear(y);
  };

  return (
    <div className={styles.container}>
      <div className={styles.summaryRow}>
        <div
          className={styles.summaryDates}
          title={
            options.showGregorianTooltip
              ? `Gregorian: ${currentRangeDisplay.fromGreg} → ${currentRangeDisplay.toGreg}`
              : undefined
          }
        >
          <span className={styles.badge}>از: {currentRangeDisplay.fromJalali}</span>
          <span className={styles.arrow}>←</span>
          <span className={styles.badge}>تا: {currentRangeDisplay.toJalali}</span>
          <span className={styles.tzTag} dir="ltr">
            {effectiveTimeZone}
          </span>
        </div>

        <Button
          size="sm"
          variant={showCalendar ? 'secondary' : 'primary'}
          onClick={handleToggleCalendar}
        >
          {showCalendar ? 'بستن تقویم' : 'انتخاب بازه دلخواه'}
        </Button>
      </div>

      <div className={styles.quickRow}>
        <span className={styles.quickLabel}>بازه‌های سریع شمسی:</span>
        {JALALI_QUICK_RANGES.map((qr) => (
          <Button key={qr.key} size="sm" variant="secondary" fill="outline" onClick={() => handleQuickRange(qr.key)}>
            {qr.label}
          </Button>
        ))}
      </div>

      {showCalendar && (
        <div className={styles.calendarCard}>
          <div className={styles.tabs}>
            <button
              type="button"
              className={`${styles.tabBtn} ${activeSide === 'from' ? styles.tabBtnActive : ''}`}
              onClick={() => {
                setActiveSide('from');
                setViewYear(fromState.year);
                setViewMonth(fromState.month);
              }}
            >
              <span>از (شروع)</span>
              <small>
                {applyDigits(
                  `${fromState.year}/${String(fromState.month).padStart(2, '0')}/${String(fromState.day).padStart(2, '0')} ${String(fromState.hour).padStart(2, '0')}:${String(fromState.minute).padStart(2, '0')}`,
                  options.digits
                )}
              </small>
            </button>
            <button
              type="button"
              className={`${styles.tabBtn} ${activeSide === 'to' ? styles.tabBtnActive : ''}`}
              onClick={() => {
                setActiveSide('to');
                setViewYear(toState.year);
                setViewMonth(toState.month);
              }}
            >
              <span>تا (پایان)</span>
              <small>
                {applyDigits(
                  `${toState.year}/${String(toState.month).padStart(2, '0')}/${String(toState.day).padStart(2, '0')} ${String(toState.hour).padStart(2, '0')}:${String(toState.minute).padStart(2, '0')}`,
                  options.digits
                )}
              </small>
            </button>
          </div>

          <div className={styles.navRow}>
            <Button size="sm" variant="secondary" onClick={() => shiftMonth(-1)} aria-label="ماه قبل">
              ‹
            </Button>
            <select
              className={styles.select}
              value={viewMonth}
              onChange={(e) => setViewMonth(Number(e.target.value))}
              aria-label="ماه"
            >
              {PERSIAN_MONTH_NAMES.slice(1).map((name, idx) => (
                <option key={name} value={idx + 1}>
                  {name}
                </option>
              ))}
            </select>
            <input
              type="number"
              className={styles.yearInput}
              min={1350}
              max={1500}
              value={viewYear}
              onChange={(e) => {
                const y = Number(e.target.value);
                if (Number.isInteger(y) && y >= 1300 && y <= 1600) {
                  setViewYear(y);
                }
              }}
              aria-label="سال"
            />
            <Button size="sm" variant="secondary" onClick={() => shiftMonth(1)} aria-label="ماه بعد">
              ›
            </Button>
          </div>

          <div className={styles.grid}>
            {PERSIAN_WEEKDAY_SHORT.map((wd) => (
              <div key={wd} className={styles.weekday}>
                {wd}
              </div>
            ))}
            {Array.from({ length: firstWd }).map((_, idx) => (
              <div key={`empty-${idx}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const d = idx + 1;
              const isToday = todayParts.year === viewYear && todayParts.month === viewMonth && todayParts.day === d;
              const isSelected = activeDraft.year === viewYear && activeDraft.month === viewMonth && activeDraft.day === d;

              return (
                <button
                  key={d}
                  type="button"
                  className={`${styles.dayBtn} ${isToday ? styles.dayToday : ''} ${isSelected ? styles.daySelected : ''}`}
                  onClick={() =>
                    setActiveDraft((prev) => ({
                      ...prev,
                      year: viewYear,
                      month: viewMonth,
                      day: d,
                    }))
                  }
                >
                  {applyDigits(String(d), options.digits)}
                </button>
              );
            })}
          </div>

          <div className={styles.timeRow}>
            <span>{activeSide === 'from' ? 'ساعت شروع:' : 'ساعت پایان:'}</span>
            <div className={styles.timeInputs} dir="ltr">
              <input
                type="number"
                min={0}
                max={23}
                value={activeDraft.hour}
                onChange={(e) =>
                  setActiveDraft((prev) => ({ ...prev, hour: Math.max(0, Math.min(23, Number(e.target.value) || 0)) }))
                }
              />
              <span>:</span>
              <input
                type="number"
                min={0}
                max={59}
                value={activeDraft.minute}
                onChange={(e) =>
                  setActiveDraft((prev) => ({
                    ...prev,
                    minute: Math.max(0, Math.min(59, Number(e.target.value) || 0)),
                  }))
                }
              />
              <span>:</span>
              <input
                type="number"
                min={0}
                max={59}
                value={activeDraft.second}
                onChange={(e) =>
                  setActiveDraft((prev) => ({
                    ...prev,
                    second: Math.max(0, Math.min(59, Number(e.target.value) || 0)),
                  }))
                }
              />
            </div>
          </div>

          <div className={styles.gregPreview}>
            {draftRange.isValid ? (
              <>
                <span>معادل میلادی ارسالی به داشبورد: </span>
                <code dir="ltr">
                  {draftRange.fromGreg} → {draftRange.toGreg}
                </code>
              </>
            ) : (
              <span className={styles.errorText}>تاریخ شروع نمی‌تواند بعد از تاریخ پایان باشد.</span>
            )}
          </div>

          <div className={styles.actions}>
            <Button size="sm" variant="primary" disabled={!draftRange.isValid} onClick={handleApply}>
              اعمال بازه به داشبورد
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setShowCalendar(false)}>
              انصراف
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

const getStyles = (theme: GrafanaTheme2) => ({
  container: css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing(1.5)};
    height: 100%;
    overflow: auto;
  `,
  summaryRow: css`
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: ${theme.spacing(1)};
  `,
  summaryDates: css`
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: ${theme.spacing(1)};
  `,
  badge: css`
    padding: 4px 10px;
    border-radius: ${theme.shape.radius.default};
    background: ${theme.colors.background.secondary};
    border: 1px solid ${theme.colors.border.weak};
    font-size: ${theme.typography.bodySmall.fontSize};
    font-weight: 600;
    unicode-bidi: isolate;
  `,
  arrow: css`
    opacity: 0.6;
  `,
  tzTag: css`
    padding: 2px 8px;
    border-radius: ${theme.shape.radius.default};
    background: ${theme.colors.action.selected};
    font-family: ${theme.typography.fontFamilyMonospace};
    font-size: 11px;
  `,
  quickRow: css`
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: ${theme.spacing(1)};
  `,
  quickLabel: css`
    font-size: ${theme.typography.bodySmall.fontSize};
    color: ${theme.colors.text.secondary};
  `,
  calendarCard: css`
    max-width: 380px;
    padding: ${theme.spacing(1.5)};
    border-radius: ${theme.shape.radius.default};
    background: ${theme.colors.background.secondary};
    border: 1px solid ${theme.colors.border.medium};
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing(1)};
  `,
  tabs: css`
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: ${theme.spacing(1)};
  `,
  tabBtn: css`
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    padding: 6px 8px;
    border-radius: ${theme.shape.radius.default};
    border: 1px solid ${theme.colors.border.weak};
    background: ${theme.colors.background.primary};
    color: ${theme.colors.text.primary};
    cursor: pointer;
    small {
      font-size: 11px;
      color: ${theme.colors.text.secondary};
      margin-top: 2px;
    }
  `,
  tabBtnActive: css`
    border-color: ${theme.colors.primary.main};
    background: ${theme.colors.action.selected};
  `,
  navRow: css`
    display: flex;
    align-items: center;
    gap: ${theme.spacing(1)};
  `,
  select: css`
    flex: 1;
    height: 30px;
    padding: 0 6px;
    border-radius: ${theme.shape.radius.default};
    border: 1px solid ${theme.colors.border.medium};
    background: ${theme.colors.background.primary};
    color: ${theme.colors.text.primary};
  `,
  yearInput: css`
    width: 72px;
    height: 30px;
    text-align: center;
    border-radius: ${theme.shape.radius.default};
    border: 1px solid ${theme.colors.border.medium};
    background: ${theme.colors.background.primary};
    color: ${theme.colors.text.primary};
  `,
  grid: css`
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 3px;
  `,
  weekday: css`
    text-align: center;
    font-size: 11px;
    font-weight: 600;
    color: ${theme.colors.text.secondary};
    padding: 3px 0;
  `,
  dayBtn: css`
    height: 28px;
    border: 1px solid transparent;
    border-radius: ${theme.shape.radius.default};
    background: transparent;
    color: ${theme.colors.text.primary};
    cursor: pointer;
    &:hover {
      background: ${theme.colors.action.hover};
    }
  `,
  dayToday: css`
    border-color: ${theme.colors.primary.main};
    font-weight: 700;
  `,
  daySelected: css`
    background: ${theme.colors.primary.main};
    color: ${theme.colors.primary.contrastText};
    font-weight: 700;
    &:hover {
      background: ${theme.colors.primary.shade};
    }
  `,
  timeRow: css`
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: ${theme.typography.bodySmall.fontSize};
  `,
  timeInputs: css`
    display: inline-flex;
    align-items: center;
    gap: 4px;
    input {
      width: 48px;
      height: 28px;
      text-align: center;
      border-radius: ${theme.shape.radius.default};
      border: 1px solid ${theme.colors.border.medium};
      background: ${theme.colors.background.primary};
      color: ${theme.colors.text.primary};
    }
  `,
  gregPreview: css`
    font-size: 11px;
    padding: 6px 8px;
    border-radius: ${theme.shape.radius.default};
    background: ${theme.colors.background.primary};
    border: 1px solid ${theme.colors.border.weak};
    code {
      display: block;
      margin-top: 2px;
      font-family: ${theme.typography.fontFamilyMonospace};
    }
  `,
  errorText: css`
    color: ${theme.colors.error.text};
    font-weight: 600;
  `,
  actions: css`
    display: flex;
    gap: ${theme.spacing(1)};
  `,
});
