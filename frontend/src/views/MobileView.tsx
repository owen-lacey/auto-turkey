import { useMemo, useState } from 'react';
import { catalog } from '../data/catalog';
import { knownNames, sameName } from '../lib/names';
import type { PlannedTask } from '../types';
import type { CardContext } from './mobile/cardContext';
import { DishHeader } from './mobile/DishHeader';
import { PrepList } from './mobile/PrepList';
import { TaskCard } from './mobile/TaskCard';
import { groupTasks } from './mobileSections';
import type { ViewProps } from './viewProps';
import './MobileView.css';

function Section({ title, tasks, ctx }: { title: string; tasks: PlannedTask[]; ctx: CardContext }) {
  if (tasks.length === 0) return null;
  return (
    <section className="mobile-section">
      <h2>{title}</h2>
      {tasks.map((task) => (
        <TaskCard key={task.key} task={task} ctx={ctx} />
      ))}
    </section>
  );
}

export function MobileView({ facts, plan, now, name, actions }: ViewProps) {
  const [mineOnly, setMineOnly] = useState(false);
  const known = useMemo(() => knownNames(facts, name), [facts, name]);
  const ctx: CardContext = { facts, name, actions, now, known };

  const isMine = (dishName: string) => {
    const dish = facts.dishes.get(dishName);
    return sameName(dish?.claimedBy ?? null, name) || sameName(dish?.cook ?? null, name);
  };
  const shown = mineOnly ? plan.tasks.filter((t) => isMine(t.dishName)) : plan.tasks;
  const sections = groupTasks(shown, now);
  const dishes = mineOnly ? catalog.dishes.filter((d) => isMine(d.name)) : catalog.dishes;

  return (
    <div className="mobile-view">
      <label className="mine-filter">
        <input type="checkbox" checked={mineOnly} onChange={(e) => setMineOnly(e.target.checked)} />
        My dishes only
      </label>

      <Section title="Now" tasks={sections.now} ctx={ctx} />
      <Section title="Next" tasks={sections.next} ctx={ctx} />
      <Section title="Later" tasks={sections.later} ctx={ctx} />
      <PrepList ctx={ctx} mineOnly={mineOnly} />

      <section className="mobile-section">
        <h2>Dishes</h2>
        {dishes.map((dish) => (
          <div key={dish.name} className="dish-row">
            <DishHeader dishName={dish.name} ctx={ctx} />
          </div>
        ))}
        {dishes.length === 0 && <p className="mobile-empty">Nothing here yet. Claim a dish or become its cook.</p>}
      </section>

      {sections.done.length > 0 && (
        <details className="mobile-section done-section">
          <summary>Done ({sections.done.length})</summary>
          {sections.done.map((task) => (
            <TaskCard key={task.key} task={task} ctx={ctx} />
          ))}
        </details>
      )}
    </div>
  );
}
