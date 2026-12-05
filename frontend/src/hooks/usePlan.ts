import { useEffect, useMemo, useState } from 'react';
import { solveInWorker } from '../services/solverClient';
import { toSolveInput } from '../solver/solveInput';
import type { Facts, Plan } from '../types';

interface PlanState {
  plan: Plan | null;
  error: string | null;
}

/** Solves again whenever a fact the plan depends on changes; claims, cooks and acks don't. */
export function usePlan(facts: Facts | null): PlanState {
  const [state, setState] = useState<PlanState>({ plan: null, error: null });
  const inputJson = useMemo(() => {
    const input = facts && toSolveInput(facts);
    return input ? JSON.stringify(input) : null;
  }, [facts]);

  useEffect(() => {
    if (inputJson === null) return;
    let cancelled = false;
    solveInWorker(JSON.parse(inputJson))
      .then((plan) => !cancelled && setState({ plan, error: null }))
      .catch((error) => !cancelled && setState((prev) => ({ ...prev, error: String(error) })));
    return () => {
      cancelled = true;
    };
  }, [inputJson]);

  return inputJson === null ? { plan: null, error: null } : state;
}
