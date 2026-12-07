import { useMemo, useState } from 'react';
import {
  acknowledgeNudge,
  finishTask,
  setDinnerTime,
  setDishFields,
  startTask,
  undoDone,
  undoStart,
} from '../services/supabase';
import type { TaskKey, TaskStatus } from '../types';

export interface Actions {
  setDinner: (at: Date) => Promise<void>;
  start: (key: TaskKey, at: Date) => Promise<void>;
  finish: (key: TaskKey, at: Date) => Promise<void>;
  undo: (key: TaskKey, status: TaskStatus) => Promise<void>;
  acknowledge: (key: TaskKey) => Promise<void>;
  claim: (dishName: string, by: string | null) => Promise<void>;
  setCook: (dishName: string, cook: string | null) => Promise<void>;
}

/**
 * Writes facts as `name`, then refetches. A failed write is reported, not swallowed.
 * Without a name, a write first asks for one, and is dropped if none is given.
 */
export function useActions(name: string | null, askName: () => Promise<string | null>, refresh: () => Promise<void>) {
  const [error, setError] = useState<string | null>(null);

  const actions = useMemo<Actions>(() => {
    const run = async (write: () => Promise<void>) => {
      try {
        await write();
        setError(null);
        await refresh();
      } catch (e) {
        setError(String(e));
      }
    };
    const named = async (write: (by: string) => Promise<void>) => {
      const by = name ?? (await askName());
      if (by) await run(() => write(by));
    };
    return {
      setDinner: (at) => named((by) => setDinnerTime(at, by)),
      start: (key, at) => named((by) => startTask(key, by, at)),
      finish: (key, at) => named((by) => finishTask(key, by, at)),
      undo: (key, status) => run(() => (status === 'done' ? undoDone(key) : undoStart(key))),
      acknowledge: (key) => run(() => acknowledgeNudge(key, new Date())),
      claim: (dishName, claimedBy) => named((by) => setDishFields(dishName, { claimed_by: claimedBy }, by)),
      setCook: (dishName, cook) => named((by) => setDishFields(dishName, { cook }, by)),
    };
  }, [name, askName, refresh]);

  return { actions, error, clearError: () => setError(null) };
}
