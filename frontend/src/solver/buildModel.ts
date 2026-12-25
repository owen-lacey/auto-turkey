import { CpModel, LinearExpr, type BoolVar, type IntVar, type IntervalVar } from 'cpsat-js';
import { catalog } from '../data/catalog';
import type { CatalogDish, CatalogTask, SolveTaskState, TaskKey, TaskStatus } from '../types';
import { toAxisMinute, type Axis } from './axis';

export interface ModelTask {
  task: CatalogTask;
  status: TaskStatus;
  start: IntVar;
  end: IntVar;
  /** null for done tasks: they are history and occupy no machine. */
  interval: IntervalVar | null;
}

export type Mode =
  /** Everything not done ends by the deadline; run as late as possible. */
  | { goal: 'latest'; deadlineMin: number }
  /** No deadline; finish the unfinished work as early as possible. */
  | { goal: 'makespan' };

export interface BuiltModel {
  model: CpModel;
  tasks: ModelTask[];
  /** Set when `mode.goal` is 'makespan'. */
  makespan: IntVar | null;
}

type FixedStates = ReadonlyMap<TaskKey, SolveTaskState>;

const minuteOf = (axis: Axis, ms: number | null | undefined) => (ms == null ? null : toAxisMinute(axis, ms));

function addTask(model: CpModel, task: CatalogTask, state: SolveTaskState | undefined, axis: Axis): ModelTask {
  const done = minuteOf(axis, state?.doneAtMs);
  const started = minuteOf(axis, state?.startedAtMs);
  if (done !== null) {
    // Done without a start counts as started and finished at the same moment.
    const startedAt = started ?? done;
    const start = model.newIntVar(startedAt, startedAt, `start_${task.key}`);
    const end = model.newIntVar(done, done, `end_${task.key}`);
    return { task, status: 'done', start, end, interval: null };
  }
  const start = model.newIntVar(started ?? axis.nowMin, started ?? axis.upperMin, `start_${task.key}`);
  const end = model.newIntVar(0, axis.upperMin, `end_${task.key}`);
  const interval = model.newIntervalVar(start, task.durationMinutes, end, `interval_${task.key}`);
  return { task, status: started === null ? 'pending' : 'started', start, end, interval };
}

/** Within a dish each task follows the previous one, unless it has already started. */
function addDish(model: CpModel, dish: CatalogDish, fixed: FixedStates, axis: Axis): ModelTask[] {
  const tasks = dish.scheduled.map((t) => addTask(model, t, fixed.get(t.key), axis));
  tasks.forEach((current, i) => {
    if (i > 0 && current.status === 'pending') model.add(current.start.ge(tasks[i - 1].end));
  });
  return tasks;
}

/** One optional interval per machine copy (Hob #1..#4), exactly one present. */
function addCapacityChoice(model: CpModel, t: ModelTask, copies: IntervalVar[][]): void {
  const present: BoolVar[] = copies.map((lane, i) => {
    const isPresent = model.newBoolVar(`present_${t.task.key}_${i}`);
    lane.push(
      model.newOptionalIntervalVar(t.start, t.task.durationMinutes, t.end, isPresent, `opt_${t.task.key}_${i}`),
    );
    return isPresent;
  });
  model.add(present.reduce((sum, p) => sum.plus(p), LinearExpr.fromConstant(0)).equals(1));
}

function addMachineConstraints(model: CpModel, tasks: ModelTask[]): void {
  for (const machine of catalog.machines) {
    const copies: IntervalVar[][] = Array.from({ length: machine.maxCapacity }, () => []);
    for (const t of tasks) {
      if (t.interval === null || t.task.machine !== machine.name) continue;
      if (machine.maxCapacity > 1) addCapacityChoice(model, t, copies);
      else copies[0].push(t.interval);
    }
    copies.filter((lane) => lane.length > 1).forEach((lane) => model.addNoOverlap(lane));
  }
}

/** Total minutes by which pending tasks miss their `aheadMinutes` target. */
function addShortfall(model: CpModel, pending: ModelTask[], axis: Axis, deadlineMin: number): LinearExpr {
  return pending
    .filter((t) => t.task.aheadMinutes > 0)
    .reduce((sum, t) => {
      const shortfall = model.newIntVar(0, axis.upperMin, `shortfall_${t.task.key}`);
      model.add(shortfall.ge(t.end.plus(t.task.aheadMinutes - deadlineMin)));
      return sum.plus(shortfall);
    }, LinearExpr.fromConstant(0));
}

/**
 * In priority order: miss the `aheadMinutes` targets by as little as possible, push the
 * earliest start as late as possible, then every other task, so off-critical-path tasks
 * don't jump on a re-solve.
 */
function addLatestObjective(model: CpModel, tasks: ModelTask[], axis: Axis, deadlineMin: number): void {
  const pending = tasks.filter((t) => t.status === 'pending');
  if (pending.length === 0) return;
  const earliest = model.newIntVar(0, axis.upperMin, 'earliest');
  pending.forEach((t) => model.add(earliest.le(t.start)));
  const big = tasks.length * axis.upperMin + 1;
  const sumOfStarts = pending.reduce((sum, t) => sum.plus(t.start), LinearExpr.fromConstant(0));
  const shortfall = addShortfall(model, pending, axis, deadlineMin);
  model.maximize(shortfall.times(-big * (axis.upperMin + 1)).plus(earliest.times(big)).plus(sumOfStarts));
}

function addMakespanObjective(model: CpModel, tasks: ModelTask[], axis: Axis): IntVar {
  const makespan = model.newIntVar(0, axis.upperMin, 'makespan');
  tasks.filter((t) => t.status !== 'done').forEach((t) => model.add(makespan.ge(t.end)));
  model.minimize(makespan);
  return makespan;
}

export function buildModel(fixed: FixedStates, axis: Axis, mode: Mode): BuiltModel {
  const model = new CpModel();
  const tasks = catalog.dishes.flatMap((dish) => addDish(model, dish, fixed, axis));
  addMachineConstraints(model, tasks);
  if (mode.goal === 'makespan') {
    return { model, tasks, makespan: addMakespanObjective(model, tasks, axis) };
  }
  tasks.filter((t) => t.status !== 'done').forEach((t) => model.add(t.end.le(mode.deadlineMin)));
  addLatestObjective(model, tasks, axis, mode.deadlineMin);
  return { model, tasks, makespan: null };
}
