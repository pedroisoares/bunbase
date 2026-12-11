import { describe, expect, it } from 'vitest';

import {
  COALESCE_MS,
  MAX_UNDO_STEPS,
  canRedo,
  canUndo,
  changed,
  redone,
  startHistory,
  undone,
} from '../../client/lib/undo-history.js';

describe('the undo history of an editor', () => {
  it('undoes and redoes each change in turn', () => {
    let history = startHistory('a');
    history = changed(history, 'b', undefined, 0);
    history = changed(history, 'c', undefined, 1);
    expect(canUndo(history)).toBe(true);
    expect(canRedo(history)).toBe(false);
    history = undone(history);
    expect(history.present).toBe('b');
    history = undone(history);
    expect(history.present).toBe('a');
    expect(undone(history)).toBe(history);
    history = redone(history);
    expect(history.present).toBe('b');
    // A new change drops what was undone.
    history = changed(history, 'd', undefined, 2);
    expect(canRedo(history)).toBe(false);
    expect(redone(history)).toBe(history);
  });

  it('merges quick changes of the same thing into one step', () => {
    let history = startHistory('');
    history = changed(history, 'L', 'title', 0);
    history = changed(history, 'Lo', 'title', 100);
    history = changed(history, 'Loa', 'title', 200);
    expect(history.past).toEqual(['']);
    // Another thing, or the same one after a pause, is a step of its own.
    history = changed(history, 'Loan', 'title', 200 + COALESCE_MS);
    history = changed(history, 'Loan!', 'description', 200 + COALESCE_MS);
    expect(history.past).toEqual(['', 'Loa', 'Loan']);
  });

  it('keeps at most a hundred steps and ignores a change to the same state', () => {
    let history = startHistory(0);
    for (let step = 1; step <= MAX_UNDO_STEPS + 20; step += 1)
      history = changed(history, step);
    expect(history.past).toHaveLength(MAX_UNDO_STEPS);
    expect(changed(history, history.present)).toBe(history);
  });
});
