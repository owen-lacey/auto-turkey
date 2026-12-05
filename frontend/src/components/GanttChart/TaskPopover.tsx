import { catalog } from '../../data/catalog';
import { formatTime, minutesBetween } from '../../lib/time';
import type { DishFacts, Facts, PlannedTask, TaskState } from '../../types';
import './GanttChart.css';

interface TaskPopoverProps {
  task: PlannedTask;
  late: boolean;
  facts: Facts;
  onClose: () => void;
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="popover-detail">
      <span className="detail-label">{label}</span>
      <span className="detail-value">{value}</span>
    </div>
  );
}

const byLine = (verb: string, at: Date | null, by: string | null) =>
  at ? `${verb} ${formatTime(at)}${by ? ` by ${by}` : ''}` : null;

const NO_STATE: TaskState = { startedAt: null, startedBy: null, doneAt: null, doneBy: null, nudgeAckedAt: null };
const NO_DISH: DishFacts = { claimedBy: null, cook: null };

function detailRows({ task, late, facts }: Omit<TaskPopoverProps, 'onClose'>): [string, string | null][] {
  const state = facts.taskStates.get(task.key) ?? NO_STATE;
  const dish = facts.dishes.get(task.dishName) ?? NO_DISH;
  return [
    ['Status', late ? 'late' : task.status],
    ['Planned', `${formatTime(task.start)} – ${formatTime(task.end)}`],
    ['Duration', `${minutesBetween(task.start, task.end)} minutes`],
    ['Using', task.machine],
    ['Bringing', dish.claimedBy],
    ['Cook', dish.cook],
    ['', byLine('Started', state.startedAt, state.startedBy)],
    ['', byLine('Done', state.doneAt, state.doneBy)],
  ];
}

export function TaskPopover({ task, late, facts, onClose }: TaskPopoverProps) {
  const recipeUrl = catalog.dishes.find((d) => d.name === task.dishName)?.recipeUrl;
  return (
    <>
      <div className="popover-backdrop" onClick={onClose} />
      <div className="task-popover" role="dialog" aria-label={`${task.dishName} ${task.taskName}`}>
        <div className="popover-header">
          <span className="popover-dish">{task.dishName}</span>
          <button type="button" className="popover-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <h3 className="popover-task-name">{task.taskName}</h3>
        <div className="popover-details">
          {detailRows({ task, late, facts }).map(
            ([label, value]) => value && <Detail key={label + value} label={label} value={value} />,
          )}
        </div>

        {recipeUrl && (
          <div className="popover-actions">
            <a href={recipeUrl} target="_blank" rel="noopener noreferrer" className="popover-btn popover-btn-secondary">
              View Recipe
            </a>
          </div>
        )}
      </div>
    </>
  );
}
