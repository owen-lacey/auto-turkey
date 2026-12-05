import { useState, type FormEvent } from 'react';
import { DinnerPicker } from './DinnerPicker';
import './Header.css';

interface HeaderProps {
  name: string;
  onRename: (name: string) => void;
  dinnerTime: Date | null;
  onSetDinner: (at: Date) => void;
}

function NameBadge({ name, onRename }: Pick<HeaderProps, 'name' | 'onRename'>) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onRename(draft);
    setEditing(false);
  };

  if (!editing) {
    return (
      <button type="button" className="name-badge" onClick={() => setEditing(true)} title="Change your name">
        {name}
      </button>
    );
  }
  return (
    <form className="name-badge-form" onSubmit={submit}>
      <input value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Your name" autoFocus />
      <button type="submit" className="btn btn-primary" disabled={!draft.trim()}>
        Save
      </button>
      <button type="button" className="btn btn-secondary" onClick={() => setEditing(false)}>
        Cancel
      </button>
    </form>
  );
}

export function Header({ name, onRename, dinnerTime, onSetDinner }: HeaderProps) {
  return (
    <header className="app-header">
      <div className="header-content">
        <h1>Auto-Turkey</h1>
        <NameBadge name={name} onRename={onRename} />
      </div>
      {dinnerTime && (
        <div className="dinner-info">
          <span className="dinner-label">Dinner at</span>
          <DinnerPicker key={dinnerTime.getTime()} dinnerTime={dinnerTime} onSet={onSetDinner} />
        </div>
      )}
    </header>
  );
}
