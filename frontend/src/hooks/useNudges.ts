import { useEffect, useMemo, useRef } from 'react';
import { beep, vibrate } from '../lib/alert';
import { sameName } from '../lib/names';
import type { Facts, PlannedTask } from '../types';

export interface NudgeAudience {
  device: 'tablet' | 'phone';
  /** The user's name, if given; only a phone looks at it. */
  name: string | null;
}

/**
 * Tasks due to start now: pending, planned start has arrived, not yet acknowledged.
 * The tablet sees all of them; a phone sees those whose dish cook is the user, or has no cook.
 * Prep tasks have no planned start, so they are never in `tasks`.
 */
export function selectDueTasks(
  tasks: PlannedTask[],
  facts: Facts,
  now: Date,
  audience: NudgeAudience,
): PlannedTask[] {
  return tasks.filter((task) => {
    if (task.status !== 'pending' || task.start > now) return false;
    if (facts.taskStates.get(task.key)?.nudgeAckedAt) return false;
    if (audience.device === 'tablet') return true;
    const cook = facts.dishes.get(task.dishName)?.cook ?? null;
    return cook === null || sameName(cook, audience.name);
  });
}

/** Due tasks for this device, alerting (sound on the tablet, vibration on phones) when new ones arrive. */
export function useNudges(
  tasks: PlannedTask[] | null,
  facts: Facts | null,
  now: Date,
  { device, name }: NudgeAudience,
): PlannedTask[] {
  const due = useMemo(
    () => (tasks && facts ? selectDueTasks(tasks, facts, now, { device, name }) : []),
    [tasks, facts, now, device, name],
  );
  const alerted = useRef(new Set<string>());

  useEffect(() => {
    const fresh = due.filter((t) => !alerted.current.has(t.key));
    fresh.forEach((t) => alerted.current.add(t.key));
    if (fresh.length === 0) return;
    if (device === 'tablet') beep();
    else vibrate();
  }, [due, device]);

  return due;
}
