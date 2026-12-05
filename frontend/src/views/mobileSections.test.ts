import { describe, expect, it } from 'vitest';
import type { PlannedTask, TaskKey } from '../types';
import { groupTasks } from './mobileSections';

const NOW = new Date('2026-12-25T10:00:00Z');
const at = (n: number) => new Date(NOW.getTime() + n * 60_000);
const task = (key: string, startOffset: number, status: PlannedTask['status'] = 'pending'): PlannedTask => ({
  key: key as TaskKey,
  dishName: 'D',
  taskName: key,
  machine: null,
  start: at(startOffset),
  end: at(startOffset + 10),
  status,
});

describe('groupTasks', () => {
  it('puts started and late tasks in Now, the coming hour in Next, the rest in Later', () => {
    const sections = groupTasks(
      [task('later', 90), task('next', 60), task('late', -3), task('started', -20, 'started'), task('done', -40, 'done')],
      NOW,
    );
    expect(sections.now.map((t) => t.key)).toEqual(['started', 'late']);
    expect(sections.next.map((t) => t.key)).toEqual(['next']);
    expect(sections.later.map((t) => t.key)).toEqual(['later']);
    expect(sections.done.map((t) => t.key)).toEqual(['done']);
  });
});
