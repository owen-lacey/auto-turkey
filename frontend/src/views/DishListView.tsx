import type { CSSProperties } from 'react';
import { getDishColor } from '../components/GanttChart/dishColors';
import { ProgressDonut } from '../components/ProgressDonut';
import { RecipeLink } from '../components/RecipeLink';
import { catalog } from '../data/catalog';
import { countDone, dishSteps } from '../lib/progress';
import { taskStatus } from '../lib/status';
import { formatDuration } from '../lib/time';
import type { CatalogDish, Facts, TaskKey } from '../types';
import './DishListView.css';

function Step({ name, detail, done }: { name: string; detail: string; done: boolean }) {
  return (
    <li className={`dish-step ${done ? 'done' : ''}`}>
      <span>{name}</span>
      <span className="dish-step-detail">{detail}</span>
    </li>
  );
}

function DishCard({ dish, facts }: { dish: CatalogDish; facts: Facts }) {
  const { claimedBy, cook } = facts.dishes.get(dish.name) ?? { claimedBy: null, cook: null };
  const isDone = (key: TaskKey) => taskStatus(facts.taskStates.get(key)) === 'done';
  const steps = dishSteps(dish, facts);
  const doneCount = countDone(steps);
  const cookingMinutes = dish.scheduled.reduce((sum, t) => sum + t.durationMinutes, 0);
  const machines = [...new Set(dish.scheduled.flatMap((t) => (t.machine ? [t.machine] : [])))];
  // Same colours as the timeline; dishes with nothing on the timeline get none.
  const color = dish.scheduled.length > 0 ? getDishColor(dish.name).border : undefined;

  return (
    <li className="dish-card" style={{ '--dish-color': color } as CSSProperties}>
      <div className="dish-card-header">
        <span className="dish-card-name">{dish.name}</span>
        {dish.recipeUrl && <RecipeLink url={dish.recipeUrl} />}
        {claimedBy && <span className="badge badge-claim">Bringing: {claimedBy}</span>}
        {cook && <span className="badge badge-cook">Cook: {cook}</span>}
        <span className="dish-card-progress">
          {doneCount}/{steps.length} done
          <ProgressDonut done={doneCount} total={steps.length} />
        </span>
      </div>
      <p className="dish-card-meta">
        {cookingMinutes > 0 ? `${formatDuration(cookingMinutes)} cooking` : 'No cooking'}
        {machines.length > 0 && ` · ${machines.join(', ')}`}
      </p>
      <ol className="dish-steps">
        {dish.prep.map((p) => (
          <Step key={p.key} name={p.taskName} detail="Prep" done={isDone(p.key)} />
        ))}
        {dish.scheduled.map((t) => (
          <Step
            key={t.key}
            name={t.taskName}
            detail={[formatDuration(t.durationMinutes), t.machine].filter(Boolean).join(' · ')}
            done={isDone(t.key)}
          />
        ))}
      </ol>
    </li>
  );
}

export function DishListView({ facts }: { facts: Facts }) {
  return (
    <ul className="dish-list">
      {catalog.dishes.map((dish) => (
        <DishCard key={dish.name} dish={dish} facts={facts} />
      ))}
    </ul>
  );
}
