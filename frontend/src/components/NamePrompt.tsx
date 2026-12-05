import { useState, type FormEvent } from 'react';
import './NamePrompt.css';

interface NamePromptProps {
  onSubmit: (name: string) => void;
}

export function NamePrompt({ onSubmit }: NamePromptProps) {
  const [draft, setDraft] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(draft);
  };

  return (
    <div className="name-prompt">
      <form className="name-prompt-card" onSubmit={submit}>
        <h1>Auto-Turkey</h1>
        <p>Who are you? Your name goes on everything you start, finish or claim.</p>
        <input
          className="name-prompt-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Your name"
          autoComplete="given-name"
          autoFocus
          aria-label="Your name"
        />
        <button type="submit" className="btn btn-primary" disabled={!draft.trim()}>
          Continue
        </button>
      </form>
    </div>
  );
}
