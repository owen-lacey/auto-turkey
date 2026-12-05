import { useState } from 'react';
import { isFuture, minutesAgo, todayAt } from '../../lib/time';

const QUICK_MINUTES = [5, 10, 15, 30, 60];

interface EarlierPanelProps {
  onPick: (at: Date) => void;
}

/** Record a start in the past: minutes ago, or a time today. */
export function EarlierPanel({ onPick }: EarlierPanelProps) {
  const [time, setTime] = useState('');
  const [error, setError] = useState<string | null>(null);

  const pickTime = () => {
    const at = todayAt(time, new Date());
    if (isFuture(at)) setError('That time is in the future');
    else onPick(at);
  };

  return (
    <div className="earlier-panel">
      <div className="earlier-quick">
        {QUICK_MINUTES.map((m) => (
          <button key={m} type="button" className="btn btn-secondary" onClick={() => onPick(minutesAgo(m))}>
            {m} min ago
          </button>
        ))}
      </div>
      <div className="earlier-time">
        <input
          type="time"
          value={time}
          onChange={(e) => {
            setTime(e.target.value);
            setError(null);
          }}
          aria-label="Started at"
        />
        <button type="button" className="btn btn-secondary" disabled={!time} onClick={pickTime}>
          Started at this time
        </button>
      </div>
      {error && <p className="earlier-error">{error}</p>}
    </div>
  );
}
