/**
 * A Result is either a success carrying `data` or a failure carrying `error`.
 *
 * Why not just throw? A thrown error is invisible in a function's type, so
 * callers forget to handle it. With Result, TypeScript forces you to check
 * `result.ok` before you can touch `result.data`.
 */
export type Result<T, E> = { ok: true; data: T } | { ok: false; error: E };

export const ok = <T>(data: T): { ok: true; data: T } => ({ ok: true, data });

export const err = <E>(error: E): { ok: false; error: E } => ({ ok: false, error });
