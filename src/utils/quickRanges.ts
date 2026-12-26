import {
  DEFAULT_TIMEZONE,
  epochMsToJalaliParts,
  jalaliDateTimeToEpochMs,
  jalaliMonthLength,
  resolveEffectiveTimeZone,
} from './jalali';

export type QuickRangeKey = 'today' | 'thisMonth' | 'lastMonth' | 'thisYear';

export interface JalaliQuickRangeResult {
  key: QuickRangeKey;
  label: string;
  from: number; // Unix epoch milliseconds
  to: number; // Unix epoch milliseconds
}

export const JALALI_QUICK_RANGES: Array<{ key: QuickRangeKey; label: string }> = [
  { key: 'today', label: 'امروز' },
  { key: 'thisMonth', label: 'این ماه' },
  { key: 'lastMonth', label: 'ماه گذشته' },
  { key: 'thisYear', label: 'امسال' },
];

/**
 * Computes Unix millisecond `{ from, to }` bounds for Jalali calendar quick ranges
 * in the target IANA timezone.
 */
export function computeJalaliQuickRange(
  key: QuickRangeKey,
  nowMs: number,
  timeZone = DEFAULT_TIMEZONE
): JalaliQuickRangeResult {
  const tz = resolveEffectiveTimeZone(timeZone);
  const now = epochMsToJalaliParts(nowMs, tz);

  if (key === 'today') {
    const from = jalaliDateTimeToEpochMs(now.year, now.month, now.day, 0, 0, 0, tz, 0);
    return { key, label: 'امروز', from, to: nowMs };
  }

  if (key === 'thisMonth') {
    const from = jalaliDateTimeToEpochMs(now.year, now.month, 1, 0, 0, 0, tz, 0);
    return { key, label: 'این ماه', from, to: nowMs };
  }

  if (key === 'lastMonth') {
    let prevYear = now.year;
    let prevMonth = now.month - 1;
    if (prevMonth < 1) {
      prevMonth = 12;
      prevYear -= 1;
    }
    const lastDay = jalaliMonthLength(prevYear, prevMonth);
    const from = jalaliDateTimeToEpochMs(prevYear, prevMonth, 1, 0, 0, 0, tz, 0);
    const to = jalaliDateTimeToEpochMs(prevYear, prevMonth, lastDay, 23, 59, 59, tz, 999);
    return { key, label: 'ماه گذشته', from, to };
  }

  // thisYear
  const from = jalaliDateTimeToEpochMs(now.year, 1, 1, 0, 0, 0, tz, 0);
  return { key, label: 'امسال', from, to: nowMs };
}
