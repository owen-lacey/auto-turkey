import { useState, type CSSProperties } from 'react';
import { catalog } from '../data/catalog';
import { countDone, dishSteps, type StepProgress } from '../lib/progress';
import type { Facts, TaskStatus } from '../types';
import './TurkeyTailView.css';

const FAN_DEGREES = 240;
const BODY_RADIUS = 78;
const FIRST_CELL_RADIUS = 90;
const CELL_HEIGHT = 23;
const CELL_PITCH = 27;
/** Cell width per unit of radius, leaving a gap between neighbouring feathers. */
const CELL_SPREAD = 0.24;

const STATUS_LABELS: Record<TaskStatus, string> = { done: 'Done', started: 'Under way', pending: 'To do' };
const STATUSES: TaskStatus[] = ['done', 'started', 'pending'];

interface DishProgress {
  name: string;
  steps: StepProgress[];
  done: number;
}

interface FeatherProps {
  dish: DishProgress;
  index: number;
  selected: boolean;
  onSelect: (name: string) => void;
}

function Feather({ dish, index, selected, onSelect }: FeatherProps) {
  const angle = (index / (catalog.dishes.length - 1) - 0.5) * FAN_DEGREES;
  const tip = FIRST_CELL_RADIUS + dish.steps.length * CELL_PITCH + 4;
  const onLeft = angle < 0;
  const select = () => onSelect(dish.name);
  return (
    <g transform={`rotate(${angle})`}>
      <g
        className={`feather ${selected ? 'selected' : ''}`}
        style={{ '--feather-index': index } as CSSProperties}
        role="button"
        tabIndex={0}
        aria-pressed={selected}
        aria-label={`${dish.name}: ${dish.done} of ${dish.steps.length} done`}
        onClick={select}
        onFocus={select}
        onPointerEnter={select}
      >
        {dish.steps.map((step, i) => {
          const radius = FIRST_CELL_RADIUS + i * CELL_PITCH;
          const width = radius * CELL_SPREAD;
          return (
            <rect
              key={step.key}
              className={`feather-cell ${step.status}`}
              x={-width / 2}
              y={-radius - CELL_HEIGHT}
              width={width}
              height={CELL_HEIGHT}
              rx={7}
            />
          );
        })}
        <text
          className="feather-label"
          transform={`translate(0 ${-tip}) rotate(${onLeft ? 90 : -90})`}
          textAnchor={onLeft ? 'end' : 'start'}
          dominantBaseline="central"
        >
          {dish.name}
        </text>
      </g>
    </g>
  );
}

function DishDetail({ dish }: { dish: DishProgress | undefined }) {
  if (!dish) return <p className="tail-hint">Tap a feather to see its steps</p>;
  return (
    <>
      <h2>
        {dish.name}{' '}
        <span className="tail-count">
          {dish.done}/{dish.steps.length} done
        </span>
      </h2>
      <ol className="tail-steps">
        {dish.steps.map((step) => (
          <li key={step.key}>
            <span className={`tail-swatch ${step.status}`} />
            {step.name}
            <span className="tail-status">{STATUS_LABELS[step.status]}</span>
          </li>
        ))}
      </ol>
    </>
  );
}

/** A turkey's tail: one feather per dish, one cell per step, filling from the body outwards. */
export function TurkeyTailView({ facts }: { facts: Facts }) {
  const [selected, setSelected] = useState<string | null>(null);
  const dishes: DishProgress[] = catalog.dishes.map((dish) => {
    const steps = dishSteps(dish, facts);
    return { name: dish.name, steps, done: countDone(steps) };
  });
  const done = dishes.reduce((sum, d) => sum + d.done, 0);
  const total = dishes.reduce((sum, d) => sum + d.steps.length, 0);

  return (
    <section className="tail-view">
      <svg className="tail" viewBox="-335 -315 670 490" role="group" aria-label="Progress by dish">
        {dishes.map((dish, index) => (
          <Feather
            key={dish.name}
            dish={dish}
            index={index}
            selected={dish.name === selected}
            onSelect={setSelected}
          />
        ))}
        <circle className="tail-body" r={BODY_RADIUS} />
        <text className="tail-percent" textAnchor="middle" y={8}>
          {Math.floor((done / total) * 100)}%
        </text>
        <text className="tail-total" textAnchor="middle" y={34}>
          {done} of {total} steps
        </text>
      </svg>
      <ul className="tail-legend">
        {STATUSES.map((status) => (
          <li key={status}>
            <span className={`tail-swatch ${status}`} />
            {STATUS_LABELS[status]}
          </li>
        ))}
      </ul>
      <div className="tail-detail" aria-live="polite">
        <DishDetail dish={dishes.find((d) => d.name === selected)} />
      </div>
    </section>
  );
}
