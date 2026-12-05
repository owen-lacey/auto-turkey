import { useState } from 'react';
import { isLate } from '../../lib/status';
import { formatTime } from '../../lib/time';
import type { PlannedTask } from '../../types';
import type { CardContext } from './cardContext';
import { DishHeader } from './DishHeader';
import { EarlierPanel } from './EarlierPanel';

function PendingButtons({ task, ctx }: { task: PlannedTask; ctx: CardContext }) {
  const [earlier, setEarlier] = useState(false);
  return (
    <>
      <div className="task-buttons">
        <button type="button" className="btn btn-primary btn-big" onClick={() => ctx.actions.start(task.key, new Date())}>
          Start
        </button>
        <button type="button" className="btn btn-secondary" onClick={() => setEarlier(!earlier)}>
          Started earlier…
        </button>
      </div>
      {earlier && <EarlierPanel onPick={(at) => ctx.actions.start(task.key, at)} />}
    </>
  );
}

function TaskButtons({ task, ctx }: { task: PlannedTask; ctx: CardContext }) {
  const { actions } = ctx;
  if (task.status === 'pending') return <PendingButtons task={task} ctx={ctx} />;
  return (
    <div className="task-buttons">
      {task.status === 'started' && (
        <button
          type="button"
          className="btn btn-primary btn-big"
          onClick={() => actions.finish(task.key, new Date())}
        >
          Done
        </button>
      )}
      <button type="button" className="btn btn-secondary" onClick={() => actions.undo(task.key, task.status)}>
        Undo
      </button>
    </div>
  );
}

export function TaskCard({ task, ctx }: { task: PlannedTask; ctx: CardContext }) {
  const late = isLate(task, ctx.now);
  const label = late ? 'late' : task.status;
  return (
    <article className={`task-card ${task.status} ${late ? 'late' : ''}`}>
      <DishHeader dishName={task.dishName} ctx={ctx} />
      <div className="task-card-body">
        <h3>{task.taskName}</h3>
        <span className={`status-chip ${label}`}>{label}</span>
      </div>
      <p className="task-meta">
        {formatTime(task.start)} – {formatTime(task.end)}
        {task.machine && ` · ${task.machine}`}
      </p>
      <TaskButtons task={task} ctx={ctx} />
    </article>
  );
}
