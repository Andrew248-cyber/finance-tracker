import {
  MAX_AMOUNT_CENTS,
  centsToInputString,
  formatCents,
  formatCompactCents,
  parseAmountToCents,
  percentOf,
  sumCents,
} from '../money';

describe('parseAmountToCents', () => {
  // test.each runs the same test for every row: a compact way to cover many inputs.
  test.each([
    ['12', 1200],
    ['12.5', 1250],
    ['12.50', 1250],
    ['0.99', 99],
    ['.99', 99],
    ['5.', 500],
    ['$1,234.56', 123456],
    ['  42.10  ', 4210],
    ['0', 0],
    ['007', 700],
    ['100000000', MAX_AMOUNT_CENTS],
  ])('parses %p as %p cents', (input, expected) => {
    expect(parseAmountToCents(input)).toEqual({ ok: true, data: expected });
  });

  it('avoids float rounding bugs by never multiplying floats', () => {
    // Each comment shows what parseFloat(x) * 100 produces. Truncating those
    // (e.g. with Math.floor or `| 0`) would lose a cent.
    expect(parseAmountToCents('1.01')).toEqual({ ok: true, data: 101 });
    expect(parseAmountToCents('0.29')).toEqual({ ok: true, data: 29 }); // 0.29*100 = 28.999999999999996
    expect(parseAmountToCents('1.15')).toEqual({ ok: true, data: 115 }); // 1.15*100 = 114.99999999999999
  });

  test.each([
    ['', 'empty'],
    ['   ', 'empty'],
    ['$', 'empty'],
    ['.', 'invalid_format'],
    ['abc', 'invalid_format'],
    ['12a', 'invalid_format'],
    ['-5', 'invalid_format'],
    ['1.2.3', 'invalid_format'],
    ['1,23', 'invalid_format'],
    ['12.3a', 'invalid_format'],
    ['1e5', 'invalid_format'],
    ['12.345', 'too_many_decimals'],
    ['100000000.01', 'too_large'],
    ['99999999999999999999', 'too_large'],
  ])('rejects %p with %p', (input, error) => {
    expect(parseAmountToCents(input)).toEqual({ ok: false, error });
  });
});

describe('formatCents', () => {
  test.each([
    [0, '$0.00'],
    [5, '$0.05'],
    [99, '$0.99'],
    [100, '$1.00'],
    [123456, '$1,234.56'],
    [100000000, '$1,000,000.00'],
    [-500, '-$5.00'],
    [-123456, '-$1,234.56'],
  ])('formats %p as %p', (cents, expected) => {
    expect(formatCents(cents)).toBe(expected);
  });

  it('adds "+" for positive values only when asked', () => {
    expect(formatCents(1000, { showPlus: true })).toBe('+$10.00');
    expect(formatCents(0, { showPlus: true })).toBe('$0.00');
    expect(formatCents(-1000, { showPlus: true })).toBe('-$10.00');
  });

  it('throws on non-integer cents (a bug upstream)', () => {
    expect(() => formatCents(10.5)).toThrow('Expected integer cents');
    expect(() => formatCents(Number.NaN)).toThrow();
  });
});

describe('centsToInputString', () => {
  test.each([
    [0, '0.00'],
    [5, '0.05'],
    [1250, '12.50'],
    [123456, '1234.56'],
  ])('converts %p to %p', (cents, expected) => {
    expect(centsToInputString(cents)).toBe(expected);
  });

  it('round-trips through parseAmountToCents', () => {
    for (const cents of [1, 99, 100, 1234, 987654321]) {
      expect(parseAmountToCents(centsToInputString(cents))).toEqual({ ok: true, data: cents });
    }
  });
});

describe('sumCents', () => {
  it('sums integers exactly', () => {
    expect(sumCents([10, 20])).toBe(30); // vs 0.1 + 0.2 = 0.30000000000000004 in dollars
    expect(sumCents([])).toBe(0);
  });
});

describe('percentOf', () => {
  it('rounds to whole percent', () => {
    expect(percentOf(1, 3)).toBe(33);
    expect(percentOf(2, 3)).toBe(67);
    expect(percentOf(50, 100)).toBe(50);
  });

  it('can exceed 100 (over budget)', () => {
    expect(percentOf(150, 100)).toBe(150);
  });

  it('returns 0 instead of NaN/Infinity when whole is 0', () => {
    expect(percentOf(0, 0)).toBe(0);
    expect(percentOf(100, 0)).toBe(0);
  });
});

describe('formatCompactCents', () => {
  test.each([
    [0, '$0'],
    [85000, '$850'],
    [99949, '$999'],
    [100000, '$1k'],
    [125000, '$1.3k'],
    [250000, '$2.5k'],
    [2500000, '$25k'],
    [99990000, '$999.9k'],
    [99996000, '$1M'], // rounds up into the next unit, never "$1000k"
    [99950, '$1k'], // $999.50 rounds to $1,000
    [100000000, '$1M'],
    [150000000, '$1.5M'],
    [-125000, '-$1.3k'],
  ])('%p -> %p', (cents, expected) => {
    expect(formatCompactCents(cents)).toBe(expected);
  });
});
