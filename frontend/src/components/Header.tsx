import { Smartphone, UserRound } from 'lucide-react';
import type { TabletView } from '../Kitchen';
import { DinnerPicker } from './DinnerPicker';
import './Header.css';

interface HeaderProps {
  name: string | null;
  onAskName: () => void;
  dinnerTime: Date | null;
  onSetDinner: (at: Date) => void;
  /** The tablet view shown; null hides the toggle. */
  view: TabletView | null;
  onViewChange: (view: TabletView) => void;
}

function NameBadge({ name, onAskName }: Pick<HeaderProps, 'name' | 'onAskName'>) {
  return (
    <button
      type="button"
      className="name-badge"
      onClick={onAskName}
      title={name ? 'Change your name' : 'Say who you are'}
      aria-label={name ? `You are ${name}. Change your name` : 'Say who you are'}
    >
      <UserRound aria-hidden size={20} />
      {name}
    </button>
  );
}

const VIEWS: [TabletView, string][] = [
  ['dishes', 'Dishes'],
  ['progress', 'Progress'],
  ['timeline', 'Timeline'],
];

function ViewToggle({ view, onViewChange }: { view: TabletView; onViewChange: (view: TabletView) => void }) {
  return (
    <div className="view-toggle" role="group" aria-label="View">
      {VIEWS.map(([value, label]) => (
        <button
          key={value}
          type="button"
          className={`btn ${view === value ? 'btn-primary' : 'btn-secondary'}`}
          aria-pressed={view === value}
          onClick={() => onViewChange(value)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function Header({ name, onAskName, dinnerTime, onSetDinner, view, onViewChange }: HeaderProps) {
  return (
    <header className="app-header">
      <div className="header-content">
        <h1>Auto-Turkey</h1>
        <NameBadge name={name} onAskName={onAskName} />
        {view && <ViewToggle view={view} onViewChange={onViewChange} />}
        {view && (
          <a className="btn btn-secondary phone-link" href="/me">
            <Smartphone aria-hidden size={20} />
            Phone view
          </a>
        )}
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
