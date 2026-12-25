import { Smartphone, UserRound } from 'lucide-react';
import { Link, useRoute } from 'wouter';
import { DinnerPicker } from './DinnerPicker';
import './Header.css';

interface HeaderProps {
  name: string | null;
  onAskName: () => void;
  dinnerTime: Date | null;
  onSetDinner: (at: Date) => void;
  /** Show links to the tablet views and the phone view. */
  showViews: boolean;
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

const VIEWS = [
  ['/', 'Dishes'],
  ['/progress', 'Progress'],
  ['/timeline', 'Timeline'],
];

function ViewLink({ href, label }: { href: string; label: string }) {
  const [active] = useRoute(href);
  return (
    <Link
      href={href}
      className={`btn ${active ? 'btn-primary' : 'btn-secondary'} header-link`}
      aria-current={active ? 'page' : undefined}
    >
      {label}
    </Link>
  );
}

function ViewNav() {
  return (
    <nav className="view-nav" aria-label="View">
      {VIEWS.map(([href, label]) => (
        <ViewLink key={href} href={href} label={label} />
      ))}
    </nav>
  );
}

export function Header({ name, onAskName, dinnerTime, onSetDinner, showViews }: HeaderProps) {
  return (
    <header className="app-header">
      <div className="header-content">
        <h1>Auto-Turkey</h1>
        <NameBadge name={name} onAskName={onAskName} />
        {showViews && <ViewNav />}
        {showViews && (
          <a className="btn btn-secondary header-link" href="/me">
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
