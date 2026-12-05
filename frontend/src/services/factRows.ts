import type { DishFacts, Facts, TaskKey, TaskState } from '../types';

export interface SettingRow {
  key: string;
  value: string;
  updated_by: string;
  updated_at: string;
}

export interface TaskStateRow {
  task_key: string;
  started_at: string | null;
  started_by: string | null;
  done_at: string | null;
  done_by: string | null;
  nudge_acked_at: string | null;
  updated_at: string;
}

export interface DishRow {
  dish_name: string;
  claimed_by: string | null;
  cook: string | null;
  updated_by: string;
  updated_at: string;
}

export const DINNER_TIME_KEY = 'dinner_time';

const toDate = (iso: string | null): Date | null => (iso === null ? null : new Date(iso));

function parseTaskState(row: TaskStateRow): TaskState {
  return {
    startedAt: toDate(row.started_at),
    startedBy: row.started_by,
    doneAt: toDate(row.done_at),
    doneBy: row.done_by,
    nudgeAckedAt: toDate(row.nudge_acked_at),
  };
}

function parseDinnerTime(settings: SettingRow[]): Date | null {
  const row = settings.find((s) => s.key === DINNER_TIME_KEY);
  if (!row) return null;
  const date = new Date(row.value);
  if (Number.isNaN(date.getTime())) throw new Error(`Stored dinner time is not a timestamp: ${row.value}`);
  return date;
}

/** The only place database rows become domain facts. */
export function parseFacts(settings: SettingRow[], taskRows: TaskStateRow[], dishRows: DishRow[]): Facts {
  const updatedAt = [...settings, ...taskRows].map((r) => new Date(r.updated_at).getTime());
  return {
    dinnerTime: parseDinnerTime(settings),
    taskStates: new Map(taskRows.map((r) => [r.task_key as TaskKey, parseTaskState(r)])),
    dishes: new Map<string, DishFacts>(dishRows.map((r) => [r.dish_name, { claimedBy: r.claimed_by, cook: r.cook }])),
    sharedNow: new Date(Math.max(0, ...updatedAt)),
  };
}
