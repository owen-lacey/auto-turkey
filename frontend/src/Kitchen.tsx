import { DinnerPicker } from './components/DinnerPicker';
import { EarliestDinnerBanner } from './components/EarliestDinnerBanner';
import { Header } from './components/Header';
import { NudgeModal } from './components/NudgeModal';
import { useKitchen } from './hooks/useKitchen';
import { GanttView } from './views/GanttView';
import { MobileView } from './views/MobileView';

const isPhone = window.location.pathname.replace(/\/+$/, '') === '/me';

type KitchenState = ReturnType<typeof useKitchen>;

function Notice({ title, detail, children }: { title: string; detail?: string; children?: React.ReactNode }) {
  return (
    <div className="notice">
      <h2>{title}</h2>
      {detail && <p>{detail}</p>}
      {children}
    </div>
  );
}

function Loading({ what }: { what: string }) {
  return (
    <div className="loading">
      <div className="loading-spinner" />
      <p>{what}</p>
    </div>
  );
}

function Main({ kitchen, name }: { kitchen: KitchenState; name: string }) {
  const { facts, factsError, plan, planError, solved, now, actions } = kitchen;
  if (!facts) return factsError ? <Notice title="Can't reach the shared kitchen" detail={factsError} /> : <Loading what="Loading…" />;
  if (!facts.dinnerTime) {
    return (
      <Notice title="Set dinner time" detail="Everyone's schedule is calculated from this.">
        <DinnerPicker dinnerTime={null} onSet={actions.setDinner} action="Set dinner time" />
      </Notice>
    );
  }
  if (planError) return <Notice title="Couldn't calculate the plan" detail={planError} />;
  if (plan?.kind === 'impossible') return <Notice title="No plan possible" detail={plan.reason} />;
  if (!solved) return <Loading what="Calculating the plan…" />;
  const view = { facts, plan: solved, now, name, actions };
  return isPhone ? <MobileView {...view} /> : <GanttView {...view} />;
}

function Errors({ kitchen }: { kitchen: KitchenState }) {
  const { actionError, clearError, facts, factsError } = kitchen;
  return (
    <>
      {actionError && (
        <div className="action-error" role="alert">
          {actionError}
          <button type="button" className="btn btn-secondary" onClick={clearError}>
            Dismiss
          </button>
        </div>
      )}
      {facts && factsError && (
        <div className="action-error" role="alert">
          {factsError}
        </div>
      )}
    </>
  );
}

export function Kitchen({ name, onRename }: { name: string; onRename: (name: string) => void }) {
  const kitchen = useKitchen(name, isPhone ? 'phone' : 'tablet');
  const { facts, solved, actions, due } = kitchen;

  return (
    <div className="app">
      <Header name={name} onRename={onRename} dinnerTime={facts?.dinnerTime ?? null} onSetDinner={actions.setDinner} />
      <Errors kitchen={kitchen} />
      {solved?.kind === 'late' && (
        <EarliestDinnerBanner dinnerTime={solved.dinnerTime} earliestDinner={solved.earliestDinner} />
      )}
      <main className="app-main">
        <Main kitchen={kitchen} name={name} />
      </main>
      {facts && due.length > 0 && (
        <NudgeModal
          tasks={due}
          facts={facts}
          onStart={(key) => actions.start(key, new Date())}
          onAcknowledge={actions.acknowledge}
        />
      )}
    </div>
  );
}
