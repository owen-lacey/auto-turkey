import { CpSolver, CpSolverStatus, type CpSolverResult } from 'cpsat-js';
import type { Plan, PlannedTask, SolveInput, TaskKey, SolveTaskState } from '../types';
import { computeAxis, minuteToDate, type Axis } from './axis';
import { buildModel, type BuiltModel, type Mode } from './buildModel';

// One worker thread, so the proven optimum (and with it the plan) does not depend on
// machine speed. The time limit is a safety net: a non-optimal answer is an error.
const PARAMS = { numWorkers: 1, maxTimeInSeconds: 20 };

let solver: Promise<CpSolver> | null = null;

interface Solved {
  built: BuiltModel;
  result: CpSolverResult;
}

function attempt(cp: CpSolver, fixed: Map<TaskKey, SolveTaskState>, axis: Axis, mode: Mode): Solved | null {
  const built = buildModel(fixed, axis, mode);
  const result = cp.solve(built.model, PARAMS);
  if (result.status === CpSolverStatus.INFEASIBLE) return null;
  if (result.status !== CpSolverStatus.OPTIMAL) {
    throw new Error(`Solver did not reach an optimal plan (${CpSolverStatus[result.status]})`);
  }
  return { built, result };
}

function plannedTasks({ built, result }: Solved, axis: Axis): PlannedTask[] {
  return built.tasks.map((t) => ({
    key: t.task.key,
    dishName: t.task.dishName,
    taskName: t.task.taskName,
    machine: t.task.machine,
    start: minuteToDate(axis, result.value(t.start)),
    end: minuteToDate(axis, result.value(t.end)),
    status: t.status,
  }));
}

/**
 * Pure function of its input: every device given the same facts gets the same plan.
 * If dinner cannot be met, finds the earliest achievable dinner and plans for that.
 */
export async function solve(input: SolveInput): Promise<Plan> {
  const cp = await (solver ??= CpSolver.create());
  const fixed = new Map(input.fixed.map((f) => [f.key, f]));
  const axis = computeAxis(input);
  const dinnerTime = new Date(input.dinnerTimeMs);

  const onTime = attempt(cp, fixed, axis, { goal: 'latest', deadlineMin: axis.dinnerMin });
  if (onTime) return { kind: 'onTime', dinnerTime, tasks: plannedTasks(onTime, axis) };

  const earliest = attempt(cp, fixed, axis, { goal: 'makespan' });
  if (!earliest?.built.makespan) return { kind: 'impossible', reason: 'No schedule satisfies the machines and task order' };
  const earliestMin = earliest.result.value(earliest.built.makespan);
  const late = attempt(cp, fixed, axis, { goal: 'latest', deadlineMin: earliestMin });
  if (!late) return { kind: 'impossible', reason: 'No schedule fits the earliest achievable dinner time' };
  return {
    kind: 'late',
    dinnerTime,
    earliestDinner: minuteToDate(axis, earliestMin),
    tasks: plannedTasks(late, axis),
  };
}
