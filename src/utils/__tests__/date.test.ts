import {
  addDays,
  addMonths,
  currentMonthKey,
  daysInMonth,
  daysLeftInMonth,
  formatDisplayDate,
  formatMonthLabel,
  formatMonthShort,
  formatRelativeDay,
  isLeapYear,
  isValidIsoDate,
  isValidMonthKey,
  lastNMonths,
  monthKeyOf,
  toIsoDate,
  todayIso,
} from '../date';

describe('leap years and month lengths', () => {
  it('applies the 4/100/400 rule', () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2026)).toBe(false);
    expect(isLeapYear(1900)).toBe(false); // divisible by 100
    expect(isLeapYear(2000)).toBe(true); // divisible by 400
  });

  it('knows February length', () => {
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2026, 2)).toBe(28);
    expect(daysInMonth(2026, 4)).toBe(30);
    expect(daysInMonth(2026, 12)).toBe(31);
  });
});

describe('isValidIsoDate', () => {
  test.each(['2026-11-26', '2024-02-29', '2026-01-01', '2026-12-31'])('accepts %p', (value) => {
    expect(isValidIsoDate(value)).toBe(true);
  });

  test.each([
    '2026-02-29', // not a leap year
    '2026-02-30',
    '2026-13-01',
    '2026-00-10',
    '2026-04-31',
    '2026-11-00',
    '2026-1-5', // must be zero padded
    '26-11-26',
    '2026/11/26',
    '2026-11-26T00:00:00Z',
    '',
  ])('rejects %p', (value) => {
    expect(isValidIsoDate(value)).toBe(false);
  });
});

describe('isValidMonthKey', () => {
  it('validates YYYY-MM', () => {
    expect(isValidMonthKey('2026-11')).toBe(true);
    expect(isValidMonthKey('2026-13')).toBe(false);
    expect(isValidMonthKey('2026-1')).toBe(false);
  });
});

describe('local date conversion', () => {
  it('uses local calendar fields, not UTC', () => {
    // new Date(y, m, d, h) is interpreted in the machine's local timezone,
    // so this is 11:30pm local regardless of where the test runs.
    const lateNight = new Date(2026, 10, 26, 23, 30);
    expect(toIsoDate(lateNight)).toBe('2026-11-26');
    expect(todayIso(lateNight)).toBe('2026-11-26');
    expect(currentMonthKey(lateNight)).toBe('2026-11');
  });

  it('pads single-digit months and days', () => {
    expect(toIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('addDays', () => {
  test.each([
    ['2026-11-26', 1, '2026-11-27'],
    ['2026-11-30', 1, '2026-12-01'], // month rollover
    ['2026-12-31', 1, '2027-01-01'], // year rollover
    ['2026-03-01', -1, '2026-02-28'],
    ['2024-03-01', -1, '2024-02-29'], // leap year
    ['2026-03-08', 1, '2026-03-09'], // US DST start: still exactly one day
    ['2026-11-01', 1, '2026-11-02'], // US DST end
    ['2026-11-26', 0, '2026-11-26'],
  ])('%p + %p days = %p', (start, days, expected) => {
    expect(addDays(start, days)).toBe(expected);
  });

  it('throws on invalid input instead of producing garbage', () => {
    expect(() => addDays('2026-02-30', 1)).toThrow('Invalid ISO date');
  });
});

describe('month helpers', () => {
  it('extracts the month key', () => {
    expect(monthKeyOf('2026-11-26')).toBe('2026-11');
  });

  test.each([
    ['2026-11', 1, '2026-12'],
    ['2026-12', 1, '2027-01'],
    ['2026-01', -1, '2025-12'],
    ['2026-11', -11, '2025-12'],
    ['2026-11', -23, '2024-12'],
    ['2026-11', 0, '2026-11'],
  ])('addMonths(%p, %p) = %p', (start, n, expected) => {
    expect(addMonths(start, n)).toBe(expected);
  });

  it('lists the last N months oldest-first, crossing a year boundary', () => {
    expect(lastNMonths('2026-02', 4)).toEqual(['2025-11', '2025-12', '2026-01', '2026-02']);
    expect(lastNMonths('2026-02', 1)).toEqual(['2026-02']);
    expect(lastNMonths('2026-02', 0)).toEqual([]);
  });
});

describe('formatting', () => {
  it('formats month labels and display dates', () => {
    expect(formatMonthLabel('2026-11')).toBe('Nov 2026');
    expect(formatMonthShort('2026-01')).toBe('Jan');
    expect(formatDisplayDate('2026-11-26')).toBe('Nov 26, 2026');
    expect(formatDisplayDate('2026-01-05')).toBe('Jan 5, 2026');
  });
});

describe('formatRelativeDay', () => {
  it('labels today, yesterday, and falls back to a full date', () => {
    expect(formatRelativeDay('2026-11-26', '2026-11-26')).toBe('Today');
    expect(formatRelativeDay('2026-11-25', '2026-11-26')).toBe('Yesterday');
    expect(formatRelativeDay('2026-12-31', '2027-01-01')).toBe('Yesterday'); // across a year boundary
    expect(formatRelativeDay('2026-11-24', '2026-11-26')).toBe('Nov 24, 2026');
  });
});

describe('daysLeftInMonth', () => {
  it('counts today through the last day of the month', () => {
    expect(daysLeftInMonth('2026-11-26')).toBe(5);
    expect(daysLeftInMonth('2026-11-30')).toBe(1);
    expect(daysLeftInMonth('2026-11-01')).toBe(30);
    expect(daysLeftInMonth('2024-02-01')).toBe(29); // leap year
  });
});
