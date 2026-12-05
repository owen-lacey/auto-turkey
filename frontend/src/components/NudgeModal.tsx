import { formatTime } from '../lib/time';
import type { Facts, PlannedTask, TaskKey } from '../types';
import './NudgeModal.css';

interface NudgeModalProps {
  tasks: PlannedTask[];
  facts: Facts;
  onStart: (key: TaskKey) => void;
  onAcknowledge: (key: TaskKey) => void;
}

/** One modal for everything due now. Acknowledging a task dismisses it on every device. */
export function NudgeModal({ tasks, facts, onStart, onAcknowledge }: NudgeModalProps) {
  return (
    <>
      <div className="nudge-backdrop" />
      <div className="nudge-modal" role="alertdialog" aria-label="Tasks due now">
        <h2>Time to start</h2>
        <ul className="nudge-list">
          {tasks.map((task) => {
            const cook = facts.dishes.get(task.dishName)?.cook;
            return (
              <li key={task.key} className="nudge-item">
                <div className="nudge-task">
                  <strong>
                    {task.dishName}: {task.taskName}
                  </strong>
                  <span className="nudge-meta">
                    due {formatTime(task.start)}
                    {task.machine && ` · ${task.machine}`}
                    {cook && ` · cook ${cook}`}
                  </span>
                </div>
                <div className="nudge-actions">
                  <button type="button" className="btn btn-primary" onClick={() => onStart(task.key)}>
                    Start
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => onAcknowledge(task.key)}>
                    Acknowledge
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
