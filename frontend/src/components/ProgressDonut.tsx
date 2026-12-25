import './ProgressDonut.css';

/** Decorative: always shown beside the same count as text. */
export function ProgressDonut({ done, total }: { done: number; total: number }) {
  return (
    <svg className="progress-donut" viewBox="0 0 32 32" aria-hidden>
      <circle cx={16} cy={16} r={13} />
      <circle
        className="progress-donut-fill"
        cx={16}
        cy={16}
        r={13}
        pathLength={total}
        strokeDasharray={`${done} ${total}`}
      />
    </svg>
  );
}
