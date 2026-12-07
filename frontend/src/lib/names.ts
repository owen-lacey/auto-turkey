import type { Facts } from '../types';

export const sameName = (a: string | null, b: string | null): boolean =>
  a !== null && b !== null && a.trim().toLowerCase() === b.trim().toLowerCase();

/** Every distinct name that appears in the facts, plus the current user if named. */
export function knownNames(facts: Facts, me: string | null): string[] {
  const names = [me ?? ''];
  for (const state of facts.taskStates.values()) names.push(state.startedBy ?? '', state.doneBy ?? '');
  for (const dish of facts.dishes.values()) names.push(dish.claimedBy ?? '', dish.cook ?? '');
  const byLowerCase = new Map<string, string>();
  for (const name of names.map((n) => n.trim()).filter(Boolean)) {
    if (!byLowerCase.has(name.toLowerCase())) byLowerCase.set(name.toLowerCase(), name);
  }
  return [...byLowerCase.values()].sort((a, b) => a.localeCompare(b));
}
