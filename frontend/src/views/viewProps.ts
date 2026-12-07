import type { Actions } from '../hooks/useActions';
import type { Facts, SolvedPlan } from '../types';

export interface ViewProps {
  facts: Facts;
  plan: SolvedPlan;
  /** The wall clock, ticking every 15 seconds. */
  now: Date;
  /** The user's name, if given. */
  name: string | null;
  actions: Actions;
}
