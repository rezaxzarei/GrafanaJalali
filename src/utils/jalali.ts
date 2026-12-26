import * as jalaali from 'jalaali-js';
import { DigitStyle, JalaliDateFormat } from '../types';

export const DEFAULT_TIMEZONE = 'Asia/Tehran';

export const PERSIAN_MONTH_NAMES = [
  '',
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
] as const;

export const PERSIAN_WEEKDAY_NAMES = [
  'یکشنبه',
  'دوشنبه',
  'سه‌شنبه',
  'چهارشنبه',
  'پنج‌شنبه',
  'جمعه',
  'شنبه',
] as const;

export const PERSIAN_WEEKDAY_SHORT = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'] as const;

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
const MAX_FORMATTER_CACHE_SIZE = 32;
const TIMEZONE_PATTERN = /^[A-Za-z0-9_\/+-]+$/;
const formatterCache = new Map<string, Intl.DateTimeFormat>();

export interface JalaliDateTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  weekday: number;
  monthName: string;
  weekdayName: string;
  timeZone: string;
  usedIntl: boolean;
}

export interface GregorianDateParts {
  year: number;
  month: number;
  day: number;
}

export interface JalaliDateParts {
  year: number;
  month: number;
  day: number;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function pad4(n: number): string {
  return String(n).padStart(4, '0');
}

export function toPersianDigits(value: string): string {
  return value.replace(/[0-9]/g, (d) => PERSIAN_DIGITS[d.charCodeAt(0) - 48]);
}

export function toLatinDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

export function applyDigits(value: string, digits: DigitStyle = 'fa'): string {
  return digits === 'fa' ? toPersianDigits(value) : toLatinDigits(value);
}

function isValidTimeZone(tz: string): boolean {
  if (tz.length === 0 || tz.length > 64 || !TIMEZONE_PATTERN.test(tz)) {
    return false;
  }
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/**
 * Resolves the effective IANA timezone:
 * 1. Explicit panel option override (if valid)
 * 2. Dashboard timezone (`PanelProps.timeZone`)
 * 3. Fallback: `Asia/Tehran`
 */
export function resolveEffectiveTimeZone(panelOverride?: string, dashboardTimeZone?: string): string {
  const override = panelOverride?.trim();
  if (override && isValidTimeZone(override)) {
    return override;
  }

  const dash = dashboardTimeZone?.trim();
  if (dash) {
    if (dash.toLowerCase() === 'utc') {
      return 'UTC';
    }
    if (dash.toLowerCase() === 'browser') {
      try {
        const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
        if (browserTz && isValidTimeZone(browserTz)) {
          return browserTz;
        }
      } catch {
        // Fall through to default
      }
      return DEFAULT_TIMEZONE;
    }
    if (isValidTimeZone(dash)) {
      return dash;
    }
  }

  return DEFAULT_TIMEZONE;
}

function getCachedFormatter(key: string, locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  let fmt = formatterCache.get(key);
  if (!fmt) {
    if (formatterCache.size >= MAX_FORMATTER_CACHE_SIZE) {
      const oldestKey = formatterCache.keys().next().value;
      if (oldestKey !== undefined) {
        formatterCache.delete(oldestKey);
      }
    }
    fmt = new Intl.DateTimeFormat(locale, options);
    formatterCache.set(key, fmt);
  }
  return fmt;
}

export function isJalaliLeapYear(jy: number): boolean {
  return jalaali.isLeapJalaaliYear(jy);
}

export function jalaliMonthLength(jy: number, jm: number): number {
  return jalaali.jalaaliMonthLength(jy, jm);
}

export function isValidJalaliDate(jy: number, jm: number, jd: number): boolean {
  return jalaali.isValidJalaaliDate(jy, jm, jd);
}

export function jalaliToGregorian(jy: number, jm: number, jd: number): GregorianDateParts {
  if (!jalaali.isValidJalaaliDate(jy, jm, jd)) {
    throw new RangeError(`Invalid Jalali date: ${jy}/${jm}/${jd}`);
  }
  const { gy, gm, gd } = jalaali.toGregorian(jy, jm, jd);
  return { year: gy, month: gm, day: gd };
}

export function gregorianToJalali(gy: number, gm: number, gd: number): JalaliDateParts {
  const { jy, jm, jd } = jalaali.toJalaali(gy, gm, gd);
  return { year: jy, month: jm, day: jd };
}

interface WallClockGregorian {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  weekday: number;
}

export function getGregorianWallClockParts(epochMs: number, timeZone: string): WallClockGregorian {
  const safeEpochMs = Number.isFinite(epochMs) ? epochMs : 0;
  const tz = resolveEffectiveTimeZone(timeZone);
  const fmt = getCachedFormatter(`greg:${tz}`, 'en-US', {
    timeZone: tz,
    calendar: 'gregory',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
    weekday: 'short',
  });

  const map: Record<string, string> = {};
  for (const part of fmt.formatToParts(new Date(safeEpochMs))) {
    if (part.type !== 'literal') {
      map[part.type] = part.value;
    }
  }

  const wdMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const rawHour = Number(map.hour);

  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: rawHour === 24 ? 0 : rawHour,
    minute: Number(map.minute),
    second: Number(map.second),
    weekday: wdMap[map.weekday] ?? 0,
  };
}

function getTimezoneOffsetMs(epochMs: number, timeZone: string): number {
  const p = getGregorianWallClockParts(epochMs, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  const truncatedEpochMs = Math.floor(epochMs / 1000) * 1000;
  return asUtc - truncatedEpochMs;
}

/**
 * Resolves a Gregorian wall-clock timestamp in an IANA timezone to Unix epoch ms,
 * safely handling DST spring-forward gaps (e.g. pre-2022 Asia/Tehran midnight DST).
 */
export function zonedGregorianToEpochMs(
  gy: number,
  gm: number,
  gd: number,
  hour = 0,
  minute = 0,
  second = 0,
  timeZone = DEFAULT_TIMEZONE,
  ms = 0
): number {
  const tz = resolveEffectiveTimeZone(timeZone);
  const targetWallMs = Date.UTC(gy, gm - 1, gd, hour, minute, second);

  const offset1 = getTimezoneOffsetMs(targetWallMs, tz);
  let candidateMs = targetWallMs - offset1;
  const offset2 = getTimezoneOffsetMs(candidateMs, tz);

  if (offset2 !== offset1) {
    candidateMs = targetWallMs - offset2;
  }

  const check = getGregorianWallClockParts(candidateMs, tz);
  const checkWallMs = Date.UTC(check.year, check.month - 1, check.day, check.hour, check.minute, check.second);
  if (checkWallMs !== targetWallMs) {
    const earlierOffset = Math.min(offset1, offset2);
    candidateMs = targetWallMs - earlierOffset;
  }

  return candidateMs + ms;
}

export function jalaliDateTimeToEpochMs(
  jy: number,
  jm: number,
  jd: number,
  hour = 0,
  minute = 0,
  second = 0,
  timeZone = DEFAULT_TIMEZONE,
  ms = 0
): number {
  const g = jalaliToGregorian(jy, jm, jd);
  return zonedGregorianToEpochMs(g.year, g.month, g.day, hour, minute, second, timeZone, ms);
}

/**
 * Converts a Unix epoch millisecond timestamp to Jalali date/time parts using
 * built-in Browser Intl (`en-US-u-ca-persian`), falling back to `jalaali-js` if needed.
 */
export function epochMsToJalaliParts(
  epochMs: number,
  timeZone = DEFAULT_TIMEZONE,
  preferIntl = true
): JalaliDateTimeParts {
  const tz = resolveEffectiveTimeZone(timeZone);
  const greg = getGregorianWallClockParts(epochMs, tz);

  let year: number | null = null;
  let month: number | null = null;
  let day: number | null = null;
  let usedIntl = false;

  if (preferIntl && typeof Intl !== 'undefined' && typeof Intl.DateTimeFormat === 'function') {
    try {
      const fmt = getCachedFormatter(`persian:${tz}`, 'en-US-u-ca-persian', {
        timeZone: tz,
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
      });
      const parts: Record<string, string> = {};
      for (const p of fmt.formatToParts(new Date(epochMs))) {
        if (p.type !== 'literal') {
          parts[p.type] = p.value;
        }
      }
      const y = Number(parts.year);
      const m = Number(parts.month);
      const d = Number(parts.day);
      if (Number.isInteger(y) && Number.isInteger(m) && Number.isInteger(d) && y < 2000) {
        year = y;
        month = m;
        day = d;
        usedIntl = true;
      }
    } catch {
      // Fallback to jalaali-js below
    }
  }

  if (year === null || month === null || day === null) {
    const j = gregorianToJalali(greg.year, greg.month, greg.day);
    year = j.year;
    month = j.month;
    day = j.day;
  }

  return {
    year,
    month,
    day,
    hour: greg.hour,
    minute: greg.minute,
    second: greg.second,
    weekday: greg.weekday,
    monthName: PERSIAN_MONTH_NAMES[month] ?? '',
    weekdayName: PERSIAN_WEEKDAY_NAMES[greg.weekday] ?? '',
    timeZone: tz,
    usedIntl,
  };
}

export interface FormatJalaliOptions {
  timeZone?: string;
  dateFormat?: JalaliDateFormat;
  digits?: DigitStyle;
  includeTime?: boolean;
  includeSeconds?: boolean;
  preferIntl?: boolean;
}

export function formatEpochMsToJalali(epochMs: number, options: FormatJalaliOptions = {}): string {
  const {
    timeZone = DEFAULT_TIMEZONE,
    dateFormat = 'YYYY/MM/DD',
    digits = 'fa',
    includeTime = true,
    includeSeconds = true,
    preferIntl = true,
  } = options;

  const p = epochMsToJalaliParts(epochMs, timeZone, preferIntl);

  let dateStr: string;
  if (dateFormat === 'YYYY-MM-DD') {
    dateStr = `${pad4(p.year)}-${pad2(p.month)}-${pad2(p.day)}`;
  } else if (dateFormat === 'D MMMM YYYY') {
    dateStr = `${p.day} ${p.monthName} ${pad4(p.year)}`;
  } else {
    dateStr = `${pad4(p.year)}/${pad2(p.month)}/${pad2(p.day)}`;
  }

  if (includeTime) {
    const timeStr = includeSeconds
      ? `${pad2(p.hour)}:${pad2(p.minute)}:${pad2(p.second)}`
      : `${pad2(p.hour)}:${pad2(p.minute)}`;
    return applyDigits(`${dateStr} ${timeStr}`, digits);
  }

  return applyDigits(dateStr, digits);
}

export function formatEpochMsToGregorian(epochMs: number, timeZone = DEFAULT_TIMEZONE, includeSeconds = true): string {
  const p = getGregorianWallClockParts(epochMs, timeZone);
  const datePart = `${pad4(p.year)}-${pad2(p.month)}-${pad2(p.day)}`;
  const timePart = includeSeconds
    ? `${pad2(p.hour)}:${pad2(p.minute)}:${pad2(p.second)}`
    : `${pad2(p.hour)}:${pad2(p.minute)}`;
  return `${datePart} ${timePart}`;
}

/**
 * Adaptive axis tick formatter for uPlot time series charts to avoid overlapping Persian labels.
 */
export function formatAxisTickJalali(
  epochMs: number,
  spanMs: number,
  timeZone = DEFAULT_TIMEZONE,
  digits: DigitStyle = 'fa'
): string {
  const p = epochMsToJalaliParts(epochMs, timeZone);
  const dayMs = 86_400_000;

  let label: string;
  if (spanMs <= dayMs * 1.5) {
    label = `${pad2(p.hour)}:${pad2(p.minute)}`;
  } else if (spanMs <= dayMs * 14) {
    label = `${pad2(p.month)}/${pad2(p.day)} ${pad2(p.hour)}:${pad2(p.minute)}`;
  } else if (spanMs <= dayMs * 180) {
    label = `${p.day} ${p.monthName}`;
  } else {
    label = `${pad4(p.year)}/${pad2(p.month)}`;
  }

  return applyDigits(label, digits);
}

/**
 * Returns the weekday index in Persian week order (0 = Saturday .. 6 = Friday)
 * for day 1 of a Jalali month.
 */
export function firstWeekdayOfJalaliMonth(jy: number, jm: number, timeZone = DEFAULT_TIMEZONE): number {
  const middayMs = jalaliDateTimeToEpochMs(jy, jm, 1, 12, 0, 0, timeZone);
  const p = epochMsToJalaliParts(middayMs, timeZone);
  return (p.weekday + 1) % 7;
}
