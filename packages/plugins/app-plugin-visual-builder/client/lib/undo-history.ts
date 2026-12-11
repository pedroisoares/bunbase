/**
 * The undo history of an editor: the states before the present one, the present, and the ones undone since. A change
 * pushes the present onto the past; a change with the same `key` as the one before it, made within `COALESCE_MS` of
 * it, replaces the present instead, so typing a title is one step to undo rather than one per letter.
 */
export interface UndoHistory<T> {
  readonly past: readonly T[];
  readonly present: T;
  readonly future: readonly T[];
  /** What the last change changed, and when, to merge the next change of the same thing into it. */
  readonly last?: { readonly key: string; readonly at: number };
}

/** The most steps an editor keeps to undo. */
export const MAX_UNDO_STEPS = 100;

/** How long after a change another change of the same thing merges into it. */
export const COALESCE_MS = 1000;

export function startHistory<T>(present: T): UndoHistory<T> {
  return { past: [], present, future: [] };
}

/**
 * `history` after the present became `next`. Without a `key`, the change is always a step of its own; with one, it
 * merges into the step before when that changed the same `key` less than `COALESCE_MS` before `now`.
 */
export function changed<T>(
  history: UndoHistory<T>,
  next: T,
  key?: string,
  now: number = Date.now(),
): UndoHistory<T> {
  if (Object.is(next, history.present)) return history;
  const merge =
    key !== undefined &&
    history.last?.key === key &&
    now - history.last.at < COALESCE_MS &&
    history.future.length === 0;
  const past = merge
    ? history.past
    : [...history.past, history.present].slice(-MAX_UNDO_STEPS);
  return {
    past,
    present: next,
    future: [],
    ...(key !== undefined ? { last: { key, at: now } } : {}),
  };
}

export function canUndo<T>(history: UndoHistory<T>): boolean {
  return history.past.length > 0;
}

export function canRedo<T>(history: UndoHistory<T>): boolean {
  return history.future.length > 0;
}

/** `history` with its last change undone; unchanged when there is none. */
export function undone<T>(history: UndoHistory<T>): UndoHistory<T> {
  const previous = history.past.at(-1);
  if (previous === undefined) return history;
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
  };
}

/** `history` with its last undone change made again; unchanged when there is none. */
export function redone<T>(history: UndoHistory<T>): UndoHistory<T> {
  const [next, ...future] = history.future;
  if (next === undefined) return history;
  return {
    past: [...history.past, history.present],
    present: next,
    future,
  };
}
