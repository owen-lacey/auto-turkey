import type { PlannedTask, TaskState, TaskStatus } from '../types';

export function taskStatus(state: Pick<TaskState, 'startedAt' | 'doneAt'> | undefined): TaskStatus {
  if (state?.doneAt) return 'done';
  return state?.startedAt ? 'started' : 'pending';
}

/** Late is a display state: a pending task whose planned start has passed on the wall clock. */
export const isLate = (task: PlannedTask, now: Date): boolean => task.status === 'pending' && task.start <= now;
