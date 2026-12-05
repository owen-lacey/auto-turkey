import { isLate } from '../lib/status';
import type { PlannedTask } from '../types';

export interface MobileSections {
  now: PlannedTask[];
  next: PlannedTask[];
  later: PlannedTask[];
  done: PlannedTask[];
}

export const NEXT_WINDOW_MINUTES = 60;

const byStart = (a: PlannedTask, b: PlannedTask) => a.start.getTime() - b.start.getTime();

/** Now: started, or late. Next: starts within the hour. Later: the rest. */
export function groupTasks(tasks: PlannedTask[], now: Date): MobileSections {
  const sections: MobileSections = { now: [], next: [], later: [], done: [] };
  const nextCutoff = now.getTime() + NEXT_WINDOW_MINUTES * 60_000;
  for (const task of [...tasks].sort(byStart)) {
    if (task.status === 'done') sections.done.push(task);
    else if (task.status === 'started' || isLate(task, now)) sections.now.push(task);
    else if (task.start.getTime() <= nextCutoff) sections.next.push(task);
    else sections.later.push(task);
  }
  return sections;
}
