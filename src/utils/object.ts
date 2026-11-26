/**
 * True if any top-level field differs (===). Used to detect unsaved form edits.
 *
 * Deliberately simple: "12.5" vs "12.50" counts as a change. For a
 * "discard changes?" prompt, asking once too often is much better than
 * silently losing input.
 */
export function hasChanges<T extends object>(current: T, initial: T): boolean {
  return (Object.keys(initial) as (keyof T)[]).some((key) => current[key] !== initial[key]);
}
