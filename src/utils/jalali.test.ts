import {
  formatEpochMsToGregorian,
  formatEpochMsToJalali,
  gregorianToJalali,
  isJalaliLeapYear,
  jalaliDateTimeToEpochMs,
  jalaliMonthLength,
  jalaliToGregorian,
  resolveEffectiveTimeZone,
  zonedGregorianToEpochMs,
} from './jalali';
import { computeJalaliQuickRange } from './quickRanges';

describe('Jalali conversion & leap-year boundaries', () => {
  const requiredCases: Array<{ j: [number, number, number]; g: [number, number, number] }> = [
    { j: [1399, 12, 30], g: [2021, 3, 20] },
    { j: [1403, 1, 1], g: [2024, 3, 20] },
    { j: [1403, 12, 30], g: [2025, 3, 20] },
    { j: [1404, 1, 1], g: [2025, 3, 21] },
  ];

  test.each(requiredCases)('converts $j <-> $g accurately (jalaali-js + Intl)', ({ j, g }) => {
    const [jy, jm, jd] = j;
    const [gy, gm, gd] = g;

    expect(jalaliToGregorian(jy, jm, jd)).toEqual({ year: gy, month: gm, day: gd });
    expect(gregorianToJalali(gy, gm, gd)).toEqual({ year: jy, month: jm, day: jd });

    const middayMs = zonedGregorianToEpochMs(gy, gm, gd, 12, 0, 0, 'Asia/Tehran');
    const formatted = formatEpochMsToJalali(middayMs, {
      timeZone: 'Asia/Tehran',
      dateFormat: 'YYYY/MM/DD',
      digits: 'latn',
      includeTime: false,
      preferIntl: true,
    });
    const expected = `${String(jy).padStart(4, '0')}/${String(jm).padStart(2, '0')}/${String(jd).padStart(2, '0')}`;
    expect(formatted).toBe(expected);
  });

  test('detects leap years and Esfand month lengths', () => {
    expect(isJalaliLeapYear(1399)).toBe(true);
    expect(jalaliMonthLength(1399, 12)).toBe(30);
    expect(isJalaliLeapYear(1400)).toBe(false);
    expect(jalaliMonthLength(1400, 12)).toBe(29);
    expect(isJalaliLeapYear(1403)).toBe(true);
    expect(jalaliMonthLength(1403, 12)).toBe(30);
    expect(isJalaliLeapYear(1404)).toBe(false);
    expect(jalaliMonthLength(1404, 12)).toBe(29);
  });
});

describe('Asia/Tehran midnight boundaries & historical pre-2022 DST', () => {
  test('midnight boundary between 1399/12/30 and 1400/01/01', () => {
    const beforeNowruz = Date.parse('2021-03-20T23:59:59+03:30');
    const atNowruz = Date.parse('2021-03-21T00:00:00+03:30');

    expect(formatEpochMsToJalali(beforeNowruz, { timeZone: 'Asia/Tehran', digits: 'latn' })).toBe(
      '1399/12/30 23:59:59'
    );
    expect(formatEpochMsToJalali(atNowruz, { timeZone: 'Asia/Tehran', digits: 'latn' })).toBe('1400/01/01 00:00:00');
  });

  test('pre-2022 Asia/Tehran DST spring-forward midnight (1400/01/02 = 2021-03-22)', () => {
    const beforeDst = Date.parse('2021-03-21T23:59:59+03:30');
    const afterDst = beforeDst + 1000;

    expect(formatEpochMsToJalali(beforeDst, { timeZone: 'Asia/Tehran', digits: 'latn' })).toBe('1400/01/01 23:59:59');
    expect(formatEpochMsToJalali(afterDst, { timeZone: 'Asia/Tehran', digits: 'latn' })).toBe('1400/01/02 01:00:00');

    const requestedMidnightMs = jalaliDateTimeToEpochMs(1400, 1, 2, 0, 0, 0, 'Asia/Tehran');
    expect(formatEpochMsToGregorian(requestedMidnightMs, 'Asia/Tehran')).toBe('2021-03-22 01:00:00');
  });

  test('post-2022 Asia/Tehran non-DST midnight (1404/01/02 = 2025-03-22)', () => {
    const midnightMs = jalaliDateTimeToEpochMs(1404, 1, 2, 0, 0, 0, 'Asia/Tehran');
    expect(formatEpochMsToJalali(midnightMs, { timeZone: 'Asia/Tehran', digits: 'latn' })).toBe('1404/01/02 00:00:00');
    expect(formatEpochMsToGregorian(midnightMs, 'Asia/Tehran')).toBe('2025-03-22 00:00:00');
  });

  test('UTC vs Asia/Tehran midnight crossing on Nowruz 1404', () => {
    const instantMs = Date.parse('2025-03-20T21:00:00Z');
    expect(formatEpochMsToJalali(instantMs, { timeZone: 'UTC', digits: 'latn' })).toBe('1403/12/30 21:00:00');
    expect(formatEpochMsToJalali(instantMs, { timeZone: 'Asia/Tehran', digits: 'latn' })).toBe('1404/01/01 00:30:00');
  });
});

describe('Jalali quick ranges around Nowruz', () => {
  test('on 1404/01/01 (Nowruz): thisMonth starts 1404/01/01, lastMonth spans leap Esfand 1403/12/01..1403/12/30', () => {
    const nowMs = jalaliDateTimeToEpochMs(1404, 1, 1, 10, 30, 0, 'Asia/Tehran');

    const thisMonth = computeJalaliQuickRange('thisMonth', nowMs, 'Asia/Tehran');
    expect(formatEpochMsToJalali(thisMonth.from, { timeZone: 'Asia/Tehran', digits: 'latn' })).toBe(
      '1404/01/01 00:00:00'
    );
    expect(formatEpochMsToGregorian(thisMonth.from, 'Asia/Tehran')).toBe('2025-03-21 00:00:00');
    expect(thisMonth.to).toBe(nowMs);

    const lastMonth = computeJalaliQuickRange('lastMonth', nowMs, 'Asia/Tehran');
    expect(formatEpochMsToJalali(lastMonth.from, { timeZone: 'Asia/Tehran', digits: 'latn' })).toBe(
      '1403/12/01 00:00:00'
    );
    expect(formatEpochMsToJalali(lastMonth.to, { timeZone: 'Asia/Tehran', digits: 'latn' })).toBe(
      '1403/12/30 23:59:59'
    );
    expect(formatEpochMsToGregorian(lastMonth.from, 'Asia/Tehran')).toBe('2025-02-19 00:00:00');
    expect(formatEpochMsToGregorian(lastMonth.to, 'Asia/Tehran')).toBe('2025-03-20 23:59:59');
  });

  test('on 1403/12/30 (leap Esfand 30): thisMonth starts 1403/12/01, lastMonth spans Bahman 1403/11/01..30', () => {
    const nowMs = jalaliDateTimeToEpochMs(1403, 12, 30, 18, 0, 0, 'Asia/Tehran');

    const thisMonth = computeJalaliQuickRange('thisMonth', nowMs, 'Asia/Tehran');
    expect(formatEpochMsToJalali(thisMonth.from, { timeZone: 'Asia/Tehran', digits: 'latn' })).toBe(
      '1403/12/01 00:00:00'
    );
    expect(formatEpochMsToGregorian(thisMonth.from, 'Asia/Tehran')).toBe('2025-02-19 00:00:00');

    const lastMonth = computeJalaliQuickRange('lastMonth', nowMs, 'Asia/Tehran');
    expect(formatEpochMsToJalali(lastMonth.from, { timeZone: 'Asia/Tehran', digits: 'latn' })).toBe(
      '1403/11/01 00:00:00'
    );
    expect(formatEpochMsToJalali(lastMonth.to, { timeZone: 'Asia/Tehran', digits: 'latn' })).toBe(
      '1403/11/30 23:59:59'
    );
  });

  test('thisYear and today around Nowruz 1404', () => {
    const nowMs = jalaliDateTimeToEpochMs(1404, 1, 15, 14, 20, 0, 'Asia/Tehran');

    const thisYear = computeJalaliQuickRange('thisYear', nowMs, 'Asia/Tehran');
    expect(formatEpochMsToGregorian(thisYear.from, 'Asia/Tehran')).toBe('2025-03-21 00:00:00');

    const today = computeJalaliQuickRange('today', nowMs, 'Asia/Tehran');
    expect(formatEpochMsToJalali(today.from, { timeZone: 'Asia/Tehran', digits: 'latn' })).toBe('1404/01/15 00:00:00');
  });
});

describe('Formats, Persian digits, and timezone resolution', () => {
  test('formats all presets and digits', () => {
    const ts = jalaliDateTimeToEpochMs(1404, 1, 1, 9, 5, 7, 'Asia/Tehran');
    expect(formatEpochMsToJalali(ts, { timeZone: 'Asia/Tehran', dateFormat: 'YYYY/MM/DD', digits: 'fa' })).toBe(
      '۱۴۰۴/۰۱/۰۱ ۰۹:۰۵:۰۷'
    );
    expect(formatEpochMsToJalali(ts, { timeZone: 'Asia/Tehran', dateFormat: 'YYYY-MM-DD', digits: 'latn' })).toBe(
      '1404-01-01 09:05:07'
    );
    expect(formatEpochMsToJalali(ts, { timeZone: 'Asia/Tehran', dateFormat: 'D MMMM YYYY', digits: 'fa' })).toBe(
      '۱ فروردین ۱۴۰۴ ۰۹:۰۵:۰۷'
    );
  });

  test('resolves panel override -> dashboard timezone -> Asia/Tehran fallback', () => {
    expect(resolveEffectiveTimeZone('Europe/Berlin', 'UTC')).toBe('Europe/Berlin');
    expect(resolveEffectiveTimeZone('', 'utc')).toBe('UTC');
    expect(resolveEffectiveTimeZone('', 'Asia/Tehran')).toBe('Asia/Tehran');
    expect(resolveEffectiveTimeZone('', '')).toBe('Asia/Tehran');
    expect(resolveEffectiveTimeZone('Invalid/Zone', '')).toBe('Asia/Tehran');
  });
});
