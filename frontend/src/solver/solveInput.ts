import { catalog } from '../data/catalog';
import type { Facts, SolveInput, SolveTaskState } from '../types';

const scheduledKeys = new Set(catalog.dishes.flatMap((d) => d.scheduled.map((t) => t.key)));

/** The facts a plan depends on. Claims, cooks and nudge acknowledgements are not among them. */
export function toSolveInput(facts: Facts): SolveInput | null {
  if (facts.dinnerTime === null) return null;
  const fixed: SolveTaskState[] = [];
  for (const [key, state] of facts.taskStates) {
    if (!scheduledKeys.has(key) || (!state.startedAt && !state.doneAt)) continue;
    fixed.push({
      key,
      startedAtMs: state.startedAt?.getTime() ?? null,
      doneAtMs: state.doneAt?.getTime() ?? null,
    });
  }
  fixed.sort((a, b) => a.key.localeCompare(b.key));
  return { dinnerTimeMs: facts.dinnerTime.getTime(), sharedNowMs: facts.sharedNow.getTime(), fixed };
}
