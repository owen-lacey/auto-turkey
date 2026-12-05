import { useMemo } from 'react';
import type { Facts, PlannedTask, TaskKey } from '../../types';
import { LANE_HEIGHT } from './ganttLayout';
import { TaskBlock } from './TaskBlock';
import './GanttChart.css';

interface MachineRowProps {
  machineName: string;
  tasks: PlannedTask[];
  timeRange: { start: Date; end: Date };
  now: Date;
  facts: Facts;
  hoveredDish: string | null;
  onHoverDish: (dishName: string | null) => void;
}

// Assign lanes to overlapping tasks so they stack vertically
function assignLanes(tasks: PlannedTask[]): Map<TaskKey, number> {
  const laneAssignments = new Map<TaskKey, number>();
  const sorted = [...tasks].sort((a, b) => a.start.getTime() - b.start.getTime());
  // Track when each lane becomes free (end time of task in that lane)
  const laneEndTimes: number[] = [];

  for (const task of sorted) {
    let lane = laneEndTimes.findIndex((end) => end <= task.start.getTime());
    if (lane === -1) lane = laneEndTimes.length;
    laneEndTimes[lane] = task.end.getTime();
    laneAssignments.set(task.key, lane);
  }

  return laneAssignments;
}

export function MachineRow({ machineName, tasks, timeRange, now, facts, hoveredDish, onHoverDish }: MachineRowProps) {
  const totalMs = timeRange.end.getTime() - timeRange.start.getTime();
  const laneAssignments = useMemo(() => assignLanes(tasks), [tasks]);
  const laneCount = Math.max(...laneAssignments.values(), 0) + 1;
  const rowHeight = LANE_HEIGHT * laneCount;

  return (
    <div className="machine-row" style={{ minHeight: `${rowHeight}px` }}>
      <div className="machine-label">{machineName}</div>
      <div className="machine-timeline" style={{ minHeight: `${rowHeight}px` }}>
        {tasks.map((task) => (
          <TaskBlock
            key={task.key}
            task={task}
            facts={facts}
            now={now}
            startPercent={((task.start.getTime() - timeRange.start.getTime()) / totalMs) * 100}
            widthPercent={((task.end.getTime() - task.start.getTime()) / totalMs) * 100}
            lane={laneAssignments.get(task.key) ?? 0}
            isHighlighted={hoveredDish === task.dishName}
            onHoverDish={onHoverDish}
          />
        ))}
      </div>
    </div>
  );
}
