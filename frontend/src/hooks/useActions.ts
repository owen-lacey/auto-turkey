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

/** Writes facts as `name`, then refetches. A failed write is reported, not swallowed. */
export function useActions(name: string, refresh: () => Promise<void>) {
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
    return {
      setDinner: (at) => run(() => setDinnerTime(at, name)),
      start: (key, at) => run(() => startTask(key, name, at)),
      finish: (key, at) => run(() => finishTask(key, name, at)),
      undo: (key, status) => run(() => (status === 'done' ? undoDone(key) : undoStart(key))),
      acknowledge: (key) => run(() => acknowledgeNudge(key, new Date())),
      claim: (dishName, by) => run(() => setDishFields(dishName, { claimed_by: by }, name)),
      setCook: (dishName, cook) => run(() => setDishFields(dishName, { cook }, name)),
    };
  }, [name, refresh]);

  return { actions, error, clearError: () => setError(null) };
}
