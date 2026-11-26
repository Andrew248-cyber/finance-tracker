import { hasChanges } from '../object';

describe('hasChanges', () => {
  const initial = { type: 'expense', amountText: '', description: '', categoryId: null as string | null, date: '2026-11-26' };

  it('is false for an untouched form (even a different object with equal values)', () => {
    expect(hasChanges({ ...initial }, initial)).toBe(false);
  });

  test.each([
    ['amountText', '5'],
    ['description', 'x'],
    ['categoryId', 'food'],
    ['date', '2026-11-25'],
    ['type', 'income'],
  ] as const)('is true when %p changes', (key, value) => {
    expect(hasChanges({ ...initial, [key]: value }, initial)).toBe(true);
  });

  it('is false again if the user changes a field back', () => {
    expect(hasChanges({ ...initial, description: '' }, initial)).toBe(false);
  });
});
