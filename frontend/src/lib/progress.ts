import type { CatalogDish, Facts, TaskKey, TaskStatus } from '../types';
import { taskStatus } from './status';

export interface StepProgress {
  key: TaskKey;
  name: string;
  status: TaskStatus;
}

/** Every step of a dish with its status, prep first. */
export function dishSteps(dish: CatalogDish, facts: Facts): StepProgress[] {
  return [...dish.prep, ...dish.scheduled].map(({ key, taskName }) => ({
    key,
    name: taskName,
    status: taskStatus(facts.taskStates.get(key)),
  }));
}

export const countDone = (steps: StepProgress[]): number => steps.filter((s) => s.status === 'done').length;
