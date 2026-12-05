import { useState } from 'react';
import { isLate } from '../../lib/status';
import type { Facts, PlannedTask } from '../../types';
import { TaskPopover } from './TaskPopover';
import { getDishColor } from './dishColors';
import { LANE_HEIGHT, TASK_HEIGHT, TASK_MARGIN } from './ganttLayout';
import './GanttChart.css';

interface TaskBlockProps {
  task: PlannedTask;
  facts: Facts;
  now: Date;
  startPercent: number;
  widthPercent: number;
  lane: number;
  isHighlighted: boolean;
  onHoverDish: (dishName: string | null) => void;
}

export function TaskBlock({
  task,
  facts,
  now,
  startPercent,
  widthPercent,
  lane,
  isHighlighted,
  onHoverDish,
}: TaskBlockProps) {
  const [showPopover, setShowPopover] = useState(false);
  const late = isLate(task, now);
  const dishColor = getDishColor(task.dishName);
  const classes = ['task-block', task.status, late && 'late', isHighlighted && 'highlighted'].filter(Boolean).join(' ');

  return (
    <>
      <button
        type="button"
        className={classes}
        style={{
          left: `${startPercent}%`,
          width: `${widthPercent}%`,
          top: `${lane * LANE_HEIGHT + TASK_MARGIN}px`,
          height: `${TASK_HEIGHT}px`,
          background: task.status === 'done' ? undefined : dishColor.bg,
          borderLeft: `3px solid ${dishColor.border}`,
        }}
        onClick={() => setShowPopover(true)}
        onMouseEnter={() => onHoverDish(task.dishName)}
        onMouseLeave={() => onHoverDish(null)}
      >
        <span className="task-label">{`${task.dishName}: ${task.taskName}`}</span>
      </button>

      {showPopover && <TaskPopover task={task} late={late} facts={facts} onClose={() => setShowPopover(false)} />}
    </>
  );
}
