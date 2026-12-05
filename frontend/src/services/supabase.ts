import { createClient } from '@supabase/supabase-js';
import type { Facts, TaskKey } from '../types';
import {
  DINNER_TIME_KEY,
  parseFacts,
  type DishRow,
  type SettingRow,
  type TaskStateRow,
} from './factRows';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
if (!url || !anonKey) throw new Error('VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be set');

export const supabase = createClient(url, anonKey);

export const FACT_TABLES = ['autoturkey_settings', 'autoturkey_task_state', 'autoturkey_dishes'] as const;

async function selectAll<Row>(table: (typeof FACT_TABLES)[number]): Promise<Row[]> {
  const { data, error } = await supabase.from(table).select('*');
  if (error) throw new Error(`Reading ${table} failed: ${error.message}`);
  return data as Row[];
}

export async function fetchFacts(): Promise<Facts> {
  const [settings, taskRows, dishRows] = await Promise.all([
    selectAll<SettingRow>('autoturkey_settings'),
    selectAll<TaskStateRow>('autoturkey_task_state'),
    selectAll<DishRow>('autoturkey_dishes'),
  ]);
  return parseFacts(settings, taskRows, dishRows);
}

async function upsert(table: (typeof FACT_TABLES)[number], row: object, onConflict: string): Promise<void> {
  const { error } = await supabase.from(table).upsert(row, { onConflict });
  if (error) throw new Error(`Saving to ${table} failed: ${error.message}`);
}

const upsertTask = (row: { task_key: TaskKey } & Partial<TaskStateRow>) =>
  upsert('autoturkey_task_state', row, 'task_key');

export function setDinnerTime(dinnerTime: Date, by: string): Promise<void> {
  return upsert(
    'autoturkey_settings',
    { key: DINNER_TIME_KEY, value: dinnerTime.toISOString(), updated_by: by },
    'key',
  );
}

/** The database keeps the earliest started_at if two devices start the same task. */
export function startTask(key: TaskKey, by: string, at: Date): Promise<void> {
  return upsertTask({ task_key: key, started_at: at.toISOString(), started_by: by });
}

/** Only done_* is written, so Undo returns an unstarted task to pending; the solver treats it as started when done. */
export function finishTask(key: TaskKey, by: string, at: Date): Promise<void> {
  return upsertTask({ task_key: key, done_at: at.toISOString(), done_by: by });
}

export function undoDone(key: TaskKey): Promise<void> {
  return upsertTask({ task_key: key, done_at: null, done_by: null });
}

export function undoStart(key: TaskKey): Promise<void> {
  return upsertTask({ task_key: key, started_at: null, started_by: null });
}

export function acknowledgeNudge(key: TaskKey, at: Date): Promise<void> {
  return upsertTask({ task_key: key, nudge_acked_at: at.toISOString() });
}

export function setDishFields(
  dishName: string,
  fields: { claimed_by: string | null } | { cook: string | null },
  by: string,
): Promise<void> {
  return upsert('autoturkey_dishes', { dish_name: dishName, updated_by: by, ...fields }, 'dish_name');
}
