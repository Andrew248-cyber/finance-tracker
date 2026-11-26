import { netAmountColor } from '../amountColor';

describe('netAmountColor', () => {
  it('is green for gains, red for losses, neutral for zero', () => {
    expect(netAmountColor(1)).toBe('income');
    expect(netAmountColor(-1)).toBe('expense');
    expect(netAmountColor(0)).toBe('muted');
  });
});
