import { describe, expect, it } from 'vitest';
import { buildCatalog } from '../data/catalog';
import type { Facts, TaskKey, TaskState } from '../types';
import { countDone, dishSteps } from './progress';

const at = new Date('2026-12-25T10:00:00Z');
const state = (fields: Partial<TaskState>): TaskState => ({
  startedAt: null,
  startedBy: null,
  doneAt: null,
  doneBy: null,
  nudgeAckedAt: null,
  ...fields,
});

describe('dishSteps', () => {
  it('lists prep first and gives repeated step names their own status', () => {
    const { dishes } = buildCatalog({
      machines: [],
      dishes: [
        {
          name: 'Gammon',
          prepTasks: [{ name: 'prep' }],
          scheduledTasks: [
            { name: 'rest', durationMinutes: 15, machine: null },
            { name: 'rest', durationMinutes: 60, machine: null },
          ],
        },
      ],
    });
    const facts: Facts = {
      dinnerTime: null,
      dishes: new Map(),
      sharedNow: at,
      taskStates: new Map([
        ['Gammon/prep' as TaskKey, state({ doneAt: at })],
        ['Gammon/rest' as TaskKey, state({ startedAt: at })],
      ]),
    };
    const steps = dishSteps(dishes[0], facts);
    expect(steps.map((s) => [s.name, s.status])).toEqual([
      ['prep', 'done'],
      ['rest', 'started'],
      ['rest', 'pending'],
    ]);
    expect(countDone(steps)).toBe(1);
  });
});
