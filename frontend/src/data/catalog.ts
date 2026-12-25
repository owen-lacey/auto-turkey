import type { AppConfig, Catalog, CatalogDish, DishConfig, TaskKey } from '../types';
import config from './dishes.json';

/** Allocates `${dish}/${task}` keys, suffixing ` (2)`, ` (3)` for repeated names within a dish. */
function keyAllocator(dishName: string) {
  const seen = new Map<string, number>();
  return (taskName: string): TaskKey => {
    const occurrence = (seen.get(taskName) ?? 0) + 1;
    seen.set(taskName, occurrence);
    const suffix = occurrence === 1 ? '' : ` (${occurrence})`;
    return `${dishName}/${taskName}${suffix}` as TaskKey;
  };
}

function buildDish(dish: DishConfig): CatalogDish {
  const nextKey = keyAllocator(dish.name);
  return {
    name: dish.name,
    recipeUrl: dish.recipeUrl,
    scheduled: (dish.scheduledTasks ?? []).map((t) => ({
      key: nextKey(t.name),
      dishName: dish.name,
      taskName: t.name,
      durationMinutes: t.durationMinutes,
      machine: t.machine,
      aheadMinutes: t.aheadMinutes ?? 0,
    })),
    prep: (dish.prepTasks ?? []).map((p) => ({
      key: nextKey(p.name),
      dishName: dish.name,
      taskName: p.name,
      description: p.description,
    })),
  };
}

export function buildCatalog(appConfig: AppConfig): Catalog {
  const built = { machines: appConfig.machines, dishes: appConfig.dishes.map(buildDish) };
  const machineNames = new Set(built.machines.map((m) => m.name));
  for (const task of built.dishes.flatMap((d) => d.scheduled)) {
    if (task.machine && !machineNames.has(task.machine)) {
      throw new Error(`${task.key} uses unknown machine "${task.machine}"`);
    }
  }
  return built;
}

export const catalog: Catalog = buildCatalog(config as AppConfig);
