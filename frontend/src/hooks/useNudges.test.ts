import { describe, expect, it } from 'vitest';
import type { DishFacts, Facts, PlannedTask, TaskKey, TaskState } from '../types';
import { selectDueTasks } from './useNudges';

const NOW = new Date('2026-12-25T10:00:00Z');
const minutes = (n: number) => new Date(NOW.getTime() + n * 60_000);

const emptyState: TaskState = { startedAt: null, startedBy: null, doneAt: null, doneBy: null, nudgeAckedAt: null };

const task = (key: string, dishName: string, startOffset: number, status: PlannedTask['status'] = 'pending'): PlannedTask => ({
  key: key as TaskKey,
  dishName,
  taskName: key,
  machine: null,
  start: minutes(startOffset),
  end: minutes(startOffset + 30),
  status,
});

function facts(states: Record<string, Partial<TaskState>> = {}, dishes: Record<string, Partial<DishFacts>> = {}): Facts {
  return {
    dinnerTime: minutes(300),
    taskStates: new Map(Object.entries(states).map(([k, s]) => [k as TaskKey, { ...emptyState, ...s }])),
    dishes: new Map(Object.entries(dishes).map(([k, d]) => [k, { claimedBy: null, cook: null, ...d }])),
    sharedNow: NOW,
  };
}

const keys = (tasks: PlannedTask[]) => tasks.map((t) => t.key);
const tablet = { device: 'tablet', name: 'Ann' } as const;
const phone = { device: 'phone', name: 'Ann' } as const;

describe('selectDueTasks', () => {
  const tasks = [task('Turkey/roast', 'Turkey', -1), task('Gammon/boil', 'Gammon', -5), task('Sprouts/boil', 'Sprouts', 20)];

  it('only includes pending tasks whose planned start has arrived', () => {
    expect(keys(selectDueTasks(tasks, facts(), NOW, tablet))).toEqual(['Turkey/roast', 'Gammon/boil']);
  });

  it('includes a task whose planned start is exactly now', () => {
    expect(keys(selectDueTasks([task('A/x', 'A', 0)], facts(), NOW, tablet))).toEqual(['A/x']);
  });

  it('excludes started and done tasks', () => {
    const t = [task('A/x', 'A', -5, 'started'), task('B/y', 'B', -5, 'done')];
    expect(selectDueTasks(t, facts(), NOW, tablet)).toEqual([]);
  });

  it('excludes acknowledged tasks, even though a re-solve may have moved them', () => {
    const f = facts({ 'Turkey/roast': { nudgeAckedAt: minutes(-1) } });
    expect(keys(selectDueTasks(tasks, f, NOW, tablet))).toEqual(['Gammon/boil']);
  });

  it('shows the tablet every due task regardless of cook', () => {
    const f = facts({}, { Turkey: { cook: 'Bob' }, Gammon: { cook: 'Ann' } });
    expect(keys(selectDueTasks(tasks, f, NOW, tablet))).toEqual(['Turkey/roast', 'Gammon/boil']);
  });

  it('shows a phone only its own dishes, and dishes with no cook', () => {
    const f = facts({}, { Turkey: { cook: 'Bob' }, Gammon: { cook: 'ann' } });
    expect(keys(selectDueTasks(tasks, f, NOW, phone))).toEqual(['Gammon/boil']);
    expect(keys(selectDueTasks(tasks, facts(), NOW, phone))).toEqual(['Turkey/roast', 'Gammon/boil']);
  });

  it('does not treat a claim as cooking', () => {
    const f = facts({}, { Turkey: { claimedBy: 'Ann', cook: 'Bob' } });
    expect(keys(selectDueTasks([tasks[0]], f, NOW, phone))).toEqual([]);
  });
});
