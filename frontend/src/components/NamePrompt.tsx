import { useState, type FormEvent } from 'react';
import './NamePrompt.css';

interface NamePromptProps {
  name: string | null;
  onSubmit: (name: string) => void;
  onCancel: () => void;
}

export function NamePrompt({ name, onSubmit, onCancel }: NamePromptProps) {
  const [draft, setDraft] = useState(name ?? '');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(draft);
  };

  return (
    <div className="name-prompt" onClick={onCancel}>
      <form
        className="name-prompt-card"
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.key === 'Escape' && onCancel()}
      >
        <h2>Who are you?</h2>
        <p>Your name goes on everything you start, finish or claim.</p>
        <input
          className="name-prompt-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Your name"
          autoComplete="given-name"
          autoFocus
          aria-label="Your name"
        />
        <div className="name-prompt-buttons">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={!draft.trim()}>
            Save
          </button>
        </div>
      </form>
    </div>
  );
}
