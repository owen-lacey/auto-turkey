import { useState } from 'react';
import { toLocalInputValue } from '../lib/time';
import './DinnerPicker.css';

interface DinnerPickerProps {
  dinnerTime: Date | null;
  onSet: (at: Date) => void;
  /** Label for the commit button. */
  action?: string;
}

/** A datetime picker with an explicit commit, so half-typed values never become the dinner time. */
export function DinnerPicker({ dinnerTime, onSet, action = 'Set' }: DinnerPickerProps) {
  const current = dinnerTime ? toLocalInputValue(dinnerTime) : '';
  const [draft, setDraft] = useState(current);
  const changed = draft !== '' && draft !== current;

  return (
    <div className="dinner-picker">
      <input
        type="datetime-local"
        className="dinner-time-input"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        aria-label="Dinner time"
      />
      {changed && (
        <button type="button" className="btn btn-primary" onClick={() => onSet(new Date(draft))}>
          {action}
        </button>
      )}
    </div>
  );
}
