import { createId } from '../id';

describe('createId', () => {
  it('has a time prefix and random suffix', () => {
    expect(createId(0)).toMatch(/^0-[a-z0-9]{8}$/);
    expect(createId()).toMatch(/^[a-z0-9]+-[a-z0-9]{8}$/);
  });

  it('does not collide across many calls in the same millisecond', () => {
    const ids = new Set(Array.from({ length: 10_000 }, () => createId(1_700_000_000_000)));
    expect(ids.size).toBe(10_000);
  });
});
