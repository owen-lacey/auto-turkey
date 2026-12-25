import { useMemo, useState, type CSSProperties } from 'react';
import { MachineRow, TimeMarker } from '../components/GanttChart';
import { getDishColor } from '../components/GanttChart/dishColors';
import { catalog } from '../data/catalog';
import { useScrollEdges } from '../hooks/useScrollEdges';
import { formatTime } from '../lib/time';
import type { PlannedTask, SolvedPlan } from '../types';
import type { ViewProps } from './viewProps';
import '../components/GanttChart/GanttChart.css';
import './GanttView.css';

const HOUR_MS = 60 * 60 * 1000;
// Pad the start so the run-up is visible.
const PADDING_MS = 2 * HOUR_MS;
const NO_MACHINE = 'Resting';

/** From the earliest task (padded) to dinner, or to the earliest achievable dinner when that is later. */
function timeRangeOf(plan: SolvedPlan) {
  const end = plan.kind === 'late' ? plan.earliestDinner : plan.dinnerTime;
  const earliest = Math.min(...plan.tasks.map((t) => t.start.getTime()));
  return { start: new Date(earliest - PADDING_MS), end };
}

function groupByMachine(tasks: PlannedTask[]): [string, PlannedTask[]][] {
  const rows = new Map<string, PlannedTask[]>(catalog.machines.map((m) => [m.name, []]));
  rows.set(NO_MACHINE, []);
  tasks.forEach((task) => rows.get(task.machine ?? NO_MACHINE)?.push(task));
  return [...rows];
}

function hourLabels(range: { start: Date; end: Date }): Date[] {
  const first = new Date(range.start);
  first.setMinutes(0, 0, 0);
  const labels: Date[] = [];
  // Whole hours inside the range only, so no label sits under the row-label column.
  for (let t = first.getTime(); t <= range.end.getTime(); t += HOUR_MS) {
    if (t >= range.start.getTime()) labels.push(new Date(t));
  }
  return labels;
}

interface DishKeyProps extends Pick<ViewProps, 'facts'> {
  onHoverDish: (dishName: string | null) => void;
}

function DishKey({ facts, onHoverDish }: DishKeyProps) {
  const onChart = new Set(catalog.dishes.filter((d) => d.scheduled.length > 0).map((d) => d.name));
  return (
    <ul className="dish-key">
      {catalog.dishes.map((dish) => {
        const { claimedBy, cook } = facts.dishes.get(dish.name) ?? { claimedBy: null, cook: null };
        return (
          <li
            key={dish.name}
            className="dish-key-item"
            onMouseEnter={() => onHoverDish(dish.name)}
            onMouseLeave={() => onHoverDish(null)}
          >
            {onChart.has(dish.name) && (
              <span className="dish-key-swatch" style={{ background: getDishColor(dish.name).border }} />
            )}
            <span className="dish-key-name">{dish.name}</span>
            {claimedBy && <span className="badge badge-claim">Bringing: {claimedBy}</span>}
            {cook && <span className="badge badge-cook">Cook: {cook}</span>}
          </li>
        );
      })}
    </ul>
  );
}

export function GanttView({ facts, plan, now }: ViewProps) {
  const [hoveredDish, setHoveredDish] = useState<string | null>(null);
  const timeRange = useMemo(() => timeRangeOf(plan), [plan]);
  const rows = useMemo(() => groupByMachine(plan.tasks), [plan.tasks]);
  const labels = useMemo(() => hourLabels(timeRange), [timeRange]);
  const totalMs = timeRange.end.getTime() - timeRange.start.getTime();
  const { ref, edges, onScroll } = useScrollEdges<HTMLDivElement>();
  const fade = `${edges.left ? 'fade-left' : ''} ${edges.right ? 'fade-right' : ''}`;

  return (
    <section className="gantt-view">
      <div className={`gantt-scroll ${fade}`}>
        <div className="gantt-chart" ref={ref} onScroll={onScroll}>
          <div className="gantt-canvas" style={{ '--gantt-hours': totalMs / HOUR_MS } as CSSProperties}>
            <div className="gantt-header">
              <div className="machine-label-header">Resource</div>
              <div className="timeline-header">
                {labels.map((time) => (
                  <div
                    key={time.getTime()}
                    className="time-label"
                    style={{ left: `${((time.getTime() - timeRange.start.getTime()) / totalMs) * 100}%` }}
                  >
                    {formatTime(time)}
                  </div>
                ))}
              </div>
            </div>

            <div className="gantt-body">
              {rows.map(([machine, tasks]) => (
                <MachineRow
                  key={machine}
                  machineName={machine}
                  tasks={tasks}
                  timeRange={timeRange}
                  now={now}
                  facts={facts}
                  hoveredDish={hoveredDish}
                  onHoverDish={setHoveredDish}
                />
              ))}

              <div className="time-marker-container">
                <TimeMarker currentTime={now} timeRange={timeRange} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <DishKey facts={facts} onHoverDish={setHoveredDish} />
    </section>
  );
}
