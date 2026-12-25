import { DinnerPicker } from './components/DinnerPicker';
import { NamePrompt } from './components/NamePrompt';
import { EarliestDinnerBanner } from './components/EarliestDinnerBanner';
import { Header } from './components/Header';
import { NudgeModal } from './components/NudgeModal';
import { useState } from 'react';
import { useIdentity } from './hooks/useIdentity';
import { useKitchen } from './hooks/useKitchen';
import type { Facts } from './types';
import { DishListView } from './views/DishListView';
import { GanttView } from './views/GanttView';
import { MobileView } from './views/MobileView';
import { TurkeyTailView } from './views/TurkeyTailView';

const isPhone = window.location.pathname.replace(/\/+$/, '') === '/me';

type KitchenState = ReturnType<typeof useKitchen>;
export type TabletView = 'dishes' | 'progress' | 'timeline';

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

function Main({ kitchen, name, view }: { kitchen: KitchenState; name: string | null; view: TabletView }) {
  const { facts, factsError } = kitchen;
  if (!facts) return factsError ? <Notice title="Can't reach the shared kitchen" detail={factsError} /> : <Loading what="Loading…" />;
  if (!isPhone && view === 'dishes') return <DishListView facts={facts} />;
  if (!isPhone && view === 'progress') return <TurkeyTailView facts={facts} />;
  return <Schedule kitchen={kitchen} facts={facts} name={name} />;
}

function Schedule({ kitchen, facts, name }: { kitchen: KitchenState; facts: Facts; name: string | null }) {
  const { plan, planError, solved, now, actions } = kitchen;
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
  const props = { facts, plan: solved, now, name, actions };
  return isPhone ? <MobileView {...props} /> : <GanttView {...props} />;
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

export function Kitchen() {
  const { name, askName, asking, answer } = useIdentity();
  const kitchen = useKitchen(name, askName, isPhone ? 'phone' : 'tablet');
  const { facts, solved, actions, due } = kitchen;
  const [view, setView] = useState<TabletView>('dishes');

  return (
    <div className="app">
      <Header
        name={name}
        onAskName={() => void askName()}
        dinnerTime={facts?.dinnerTime ?? null}
        onSetDinner={actions.setDinner}
        view={isPhone ? null : view}
        onViewChange={setView}
      />
      <Errors kitchen={kitchen} />
      {solved?.kind === 'late' && (
        <EarliestDinnerBanner dinnerTime={solved.dinnerTime} earliestDinner={solved.earliestDinner} />
      )}
      <main className="app-main">
        <Main kitchen={kitchen} name={name} view={view} />
      </main>
      {facts && due.length > 0 && (
        <NudgeModal
          tasks={due}
          facts={facts}
          onStart={(key) => actions.start(key, new Date())}
          onAcknowledge={actions.acknowledge}
        />
      )}
      {asking && <NamePrompt name={name} onSubmit={answer} onCancel={() => answer(null)} />}
    </div>
  );
}
