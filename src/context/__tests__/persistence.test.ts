import type { StorageError } from '@/storage/repository';
import type { FinanceData } from '@/types/finance';
import { err, ok, type Result } from '@/types/result';
import { createPersistence, type SaveFn } from '../persistence';
import { emptyData, lunch, paycheck } from './fixtures';

type SaveResult = Result<void, StorageError>;
const failure: StorageError = { code: 'write_failed', message: 'quota exceeded' };

/**
 * A save function we control by hand: each call returns a promise that stays
 * pending until the test resolves it. This lets us reproduce timing issues,
 * like "save A is slow, save B starts", deterministically.
 */
function createControlledSave() {
  const calls: { data: FinanceData; finish: (r: SaveResult) => void }[] = [];
  const save: SaveFn = (data) =>
    new Promise<SaveResult>((resolve) => {
      calls.push({ data, finish: resolve });
    });
  return { save, calls };
}

/** Lets queued promise callbacks run (one "tick" of the microtask queue, a few times). */
const flush = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
};

const dataA: FinanceData = { transactions: [lunch], budgets: [] };
const dataAB: FinanceData = { transactions: [lunch, paycheck], budgets: [] };

describe('createPersistence', () => {
  it('saves and updates current/baseline on success', async () => {
    const save = jest.fn<Promise<SaveResult>, [FinanceData]>().mockResolvedValue(ok(undefined));
    const p = createPersistence(save, emptyData());

    await expect(p.commit(dataA)).resolves.toEqual({ ok: true });
    expect(save).toHaveBeenCalledWith(dataA);
    expect(p.getCurrent()).toBe(dataA);
  });

  it('rolls back to the last saved data when a save fails', async () => {
    const save = jest
      .fn<Promise<SaveResult>, [FinanceData]>()
      .mockResolvedValueOnce(ok(undefined)) // A saves fine
      .mockResolvedValueOnce(err(failure)); // AB fails
    const p = createPersistence(save, emptyData());

    await p.commit(dataA);
    const outcome = await p.commit(dataAB);

    expect(outcome).toEqual({ ok: false, error: failure, rollbackTo: dataA });
    expect(p.getCurrent()).toBe(dataA);
  });

  it('runs saves one at a time, in order (no overlapping writes)', async () => {
    const { save, calls } = createControlledSave();
    const p = createPersistence(save, emptyData());

    const first = p.commit(dataA);
    const second = p.commit(dataAB);
    await flush();

    // Only the first save has started; the second waits in the queue.
    expect(calls).toHaveLength(1);
    expect(calls[0]?.data).toBe(dataA);

    calls[0]?.finish(ok(undefined));
    await flush();
    expect(calls).toHaveLength(2);
    expect(calls[1]?.data).toBe(dataAB);

    calls[1]?.finish(ok(undefined));
    await expect(first).resolves.toEqual({ ok: true });
    await expect(second).resolves.toEqual({ ok: true });
    expect(p.getCurrent()).toBe(dataAB);
  });

  it('does NOT roll back an older failed save when a newer change is pending', async () => {
    const { save, calls } = createControlledSave();
    const p = createPersistence(save, emptyData());

    const first = p.commit(dataA);
    const second = p.commit(dataAB); // user made another change before A finished
    await flush();

    calls[0]?.finish(err(failure));
    // A failed, but current is AB (which includes A). Rolling back to empty
    // now would wipe out B from the screen while B's save is still running.
    await expect(first).resolves.toEqual({ ok: false, error: failure, rollbackTo: null });
    expect(p.getCurrent()).toBe(dataAB);

    await flush();
    calls[1]?.finish(ok(undefined));
    await expect(second).resolves.toEqual({ ok: true });
    expect(p.getCurrent()).toBe(dataAB);
  });

  it('rolls back to the last CONFIRMED data when every pending save fails', async () => {
    const { save, calls } = createControlledSave();
    const p = createPersistence(save, emptyData());

    const first = p.commit(dataA);
    const second = p.commit(dataAB);
    await flush();
    calls[0]?.finish(err(failure));
    await first;
    await flush();
    calls[1]?.finish(err(failure));

    const outcome = await second;
    expect(outcome).toEqual({ ok: false, error: failure, rollbackTo: emptyData() });
    expect(p.getCurrent()).toEqual(emptyData());
  });

  it('turns an unexpected thrown error into a failure and keeps the queue working', async () => {
    const save = jest
      .fn<Promise<SaveResult>, [FinanceData]>()
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValueOnce(ok(undefined));
    const p = createPersistence(save, emptyData());

    await expect(p.commit(dataA)).resolves.toMatchObject({ ok: false, error: { message: 'boom' } });
    await expect(p.commit(dataAB)).resolves.toEqual({ ok: true });
  });

  it('reset() sets a new baseline used for future rollbacks', async () => {
    const save = jest.fn<Promise<SaveResult>, [FinanceData]>().mockResolvedValue(err(failure));
    const p = createPersistence(save, emptyData());
    p.reset(dataA);

    const outcome = await p.commit(dataAB);
    expect(outcome).toEqual({ ok: false, error: failure, rollbackTo: dataA });
  });
});
