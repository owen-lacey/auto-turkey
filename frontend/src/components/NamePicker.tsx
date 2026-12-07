import { useState, type FormEvent } from 'react';
import './NamePicker.css';

interface NamePickerProps {
  label: string;
  value: string | null;
  me: string | null;
  known: string[];
  onChange: (value: string | null) => void;
}

/** A name chip that opens a list: me, names already seen, free text, and clear. */
export function NamePicker({ label, value, me, known, onChange }: NamePickerProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');

  const choose = (next: string | null) => {
    onChange(next);
    setOpen(false);
    setDraft('');
  };
  const submitDraft = (e: FormEvent) => {
    e.preventDefault();
    if (draft.trim()) choose(draft.trim());
  };
  const others = known.filter((n) => n !== me);

  return (
    <div className="name-picker">
      <button
        type="button"
        className={`name-chip ${value ? 'set' : ''}`}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className="name-chip-label">{label}</span>
        <span className="name-chip-value">{value ?? 'nobody'}</span>
      </button>
      {open && (
        <div className="name-picker-panel">
          {me && (
            <button type="button" className="name-option" onClick={() => choose(me)}>
              Me ({me})
            </button>
          )}
          {others.map((n) => (
            <button key={n} type="button" className="name-option" onClick={() => choose(n)}>
              {n}
            </button>
          ))}
          <form className="name-picker-new" onSubmit={submitDraft}>
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Someone new"
              aria-label={`${label}: new name`}
            />
            <button type="submit" disabled={!draft.trim()}>
              Add
            </button>
          </form>
          {value && (
            <button type="button" className="name-option name-option-clear" onClick={() => choose(null)}>
              Clear
            </button>
          )}
        </div>
      )}
    </div>
  );
}
