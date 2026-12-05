import { describe, expect, it } from 'vitest';
import type { TaskKey } from '../types';
import { parseFacts, type TaskStateRow } from './factRows';

const taskRow = (over: Partial<TaskStateRow>): TaskStateRow => ({
  task_key: 'Turkey/roast',
  started_at: null,
  started_by: null,
  done_at: null,
  done_by: null,
  nudge_acked_at: null,
  updated_at: '2026-12-25T09:00:00Z',
  ...over,
});

describe('parseFacts', () => {
  it('has no dinner time and epoch-0 shared now when nothing is stored', () => {
    const facts = parseFacts([], [], []);
    expect(facts.dinnerTime).toBeNull();
    expect(facts.sharedNow.getTime()).toBe(0);
  });

  it('takes the shared now from the latest settings or task-state update', () => {
    const facts = parseFacts(
      [{ key: 'dinner_time', value: '2026-12-25T15:00:00Z', updated_by: 'A', updated_at: '2026-12-25T08:00:00Z' }],
      [taskRow({ updated_at: '2026-12-25T09:30:00Z' }), taskRow({ task_key: 'Gammon/boil', updated_at: '2026-12-25T09:00:00Z' })],
      [{ dish_name: 'Turkey', claimed_by: 'A', cook: null, updated_by: 'A', updated_at: '2026-12-25T23:00:00Z' }],
    );
    expect(facts.dinnerTime).toEqual(new Date('2026-12-25T15:00:00Z'));
    expect(facts.sharedNow).toEqual(new Date('2026-12-25T09:30:00Z'));
    expect(facts.dishes.get('Turkey')).toEqual({ claimedBy: 'A', cook: null });
  });

  it('parses task timestamps', () => {
    const facts = parseFacts([], [taskRow({ started_at: '2026-12-25T09:00:00Z', started_by: 'Ann' })], []);
    const state = facts.taskStates.get('Turkey/roast' as TaskKey);
    expect(state?.startedAt).toEqual(new Date('2026-12-25T09:00:00Z'));
    expect(state?.startedBy).toBe('Ann');
    expect(state?.doneAt).toBeNull();
  });

  it('rejects a dinner time that is not a timestamp', () => {
    const bad = { key: 'dinner_time', value: '18:30', updated_by: 'A', updated_at: '2026-12-25T08:00:00Z' };
    expect(() => parseFacts([bad], [], [])).toThrow(/not a timestamp/);
  });
});
