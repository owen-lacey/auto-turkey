// ---- Static configuration (dishes.json) ----

export interface Machine {
  name: string;
  maxCapacity: number;
}

export interface PrepTaskConfig {
  name: string;
  description?: string;
}

export interface ScheduledTaskConfig {
  name: string;
  durationMinutes: number;
  machine: string | null;
  /** Aim to finish at least this long before dinner; a slip eats into it before dinner moves. */
  aheadMinutes?: number;
}

export interface DishConfig {
  name: string;
  recipeUrl?: string;
  prepTasks?: PrepTaskConfig[];
  scheduledTasks?: ScheduledTaskConfig[];
}

export interface AppConfig {
  machines: Machine[];
  dishes: DishConfig[];
}

/** `${dish}/${task}`, with ` (2)`, ` (3)` for repeated names within a dish. */
export type TaskKey = string & { readonly __brand: 'TaskKey' };

export interface CatalogTask {
  key: TaskKey;
  dishName: string;
  taskName: string;
  durationMinutes: number;
  machine: string | null;
  aheadMinutes: number;
}

export interface CatalogPrepTask {
  key: TaskKey;
  dishName: string;
  taskName: string;
  description?: string;
}

export interface CatalogDish {
  name: string;
  recipeUrl?: string;
  scheduled: CatalogTask[];
  prep: CatalogPrepTask[];
}

export interface Catalog {
  machines: Machine[];
  dishes: CatalogDish[];
}

// ---- Shared facts (Supabase) ----

export interface TaskState {
  startedAt: Date | null;
  startedBy: string | null;
  doneAt: Date | null;
  doneBy: string | null;
  nudgeAckedAt: Date | null;
}

export interface DishFacts {
  claimedBy: string | null;
  cook: string | null;
}

export interface Facts {
  /** null until someone sets it. */
  dinnerTime: Date | null;
  taskStates: Map<TaskKey, TaskState>;
  dishes: Map<string, DishFacts>;
  /**
   * Max `updated_at` over settings and task state: the shared "now" the solver
   * uses so every device computes the same plan. Epoch 0 when there are no rows
   * (the solver is not run then, as dinner time is unset).
   */
  sharedNow: Date;
}

export type TaskStatus = 'pending' | 'started' | 'done';

// ---- Solver ----

export interface SolveTaskState {
  key: TaskKey;
  startedAtMs: number | null;
  doneAtMs: number | null;
}

/** Plain, serializable, and the only thing a plan depends on. */
export interface SolveInput {
  dinnerTimeMs: number;
  sharedNowMs: number;
  /** Only tasks that have started or finished. */
  fixed: SolveTaskState[];
}

export interface PlannedTask {
  key: TaskKey;
  dishName: string;
  taskName: string;
  machine: string | null;
  start: Date;
  end: Date;
  status: TaskStatus;
}

interface PlanBody {
  tasks: PlannedTask[];
  dinnerTime: Date;
}

export type Plan =
  | ({ kind: 'onTime' } & PlanBody)
  | ({ kind: 'late'; earliestDinner: Date } & PlanBody)
  | { kind: 'impossible'; reason: string };

export type SolvedPlan = Exclude<Plan, { kind: 'impossible' }>;
