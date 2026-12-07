import { useActions } from './useActions';
import { useFacts } from './useFacts';
import { useNow } from './useNow';
import { useNudges } from './useNudges';
import { usePlan } from './usePlan';
import type { SolvedPlan } from '../types';

const TICK_MS = 15_000;

/** Everything a view needs: shared facts, the plan solved from them, the clock, writers and nudges. */
export function useKitchen(name: string | null, askName: () => Promise<string | null>, device: 'phone' | 'tablet') {
  const { facts, error: factsError, refresh } = useFacts();
  const { plan, error: planError } = usePlan(facts);
  const now = useNow(TICK_MS);
  const { actions, error: actionError, clearError } = useActions(name, askName, refresh);
  const solved: SolvedPlan | null = plan && plan.kind !== 'impossible' ? plan : null;
  const due = useNudges(solved?.tasks ?? null, facts, now, { device, name });
  return { facts, factsError, plan, planError, solved, now, actions, actionError, clearError, due };
}
