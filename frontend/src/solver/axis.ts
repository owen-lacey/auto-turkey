import { catalog } from '../data/catalog';
import type { SolveInput } from '../types';

export const MINUTE_MS = 60_000;

/** Minutes on an integer axis counted from `originMs`. */
export interface Axis {
  originMs: number;
  dinnerMin: number;
  /** Earliest minute an unstarted task may begin: the shared "now", rounded up. */
  nowMin: number;
  /** Upper bound of every variable: no feasible schedule needs more. */
  upperMin: number;
}

const totalMinutes = catalog.dishes
  .flatMap((d) => d.scheduled)
  .reduce((sum, t) => sum + t.durationMinutes, 0);

// Same horizon as the original .NET model: twice the total work, at least 8 hours.
const HORIZON_MIN = Math.max(totalMinutes * 2, 480);

export function minuteToDate(axis: Axis, minute: number): Date {
  return new Date(axis.originMs + minute * MINUTE_MS);
}

export function computeAxis(input: SolveInput): Axis {
  const fixedMs = input.fixed.flatMap((f) => [f.startedAtMs ?? f.doneAtMs, f.doneAtMs]).filter((v) => v !== null);
  const originMs =
    Math.floor(Math.min(input.dinnerTimeMs - HORIZON_MIN * MINUTE_MS, ...fixedMs) / MINUTE_MS) * MINUTE_MS;
  const toMin = (ms: number) => (ms - originMs) / MINUTE_MS;
  const dinnerMin = Math.floor(toMin(input.dinnerTimeMs));
  // A sharedNow before the origin constrains nothing, so clamp instead of stretching the axis.
  const nowMin = Math.max(0, Math.ceil(toMin(input.sharedNowMs)));
  const latestFixedMin = Math.floor(toMin(Math.max(0, ...fixedMs)));
  return {
    originMs,
    dinnerMin,
    nowMin,
    upperMin: Math.max(dinnerMin, nowMin, latestFixedMin) + totalMinutes,
  };
}

export function toAxisMinute(axis: Axis, ms: number): number {
  return Math.floor((ms - axis.originMs) / MINUTE_MS);
}
