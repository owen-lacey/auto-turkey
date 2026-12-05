import { RecipeLink } from '../../components/RecipeLink';
import { catalog } from '../../data/catalog';
import { sameName } from '../../lib/names';
import type { CatalogPrepTask, PrepTaskWhen } from '../../types';
import type { CardContext } from './cardContext';

const GROUPS: { when: PrepTaskWhen; title: string }[] = [
  { when: 'Morning', title: 'Prep: morning' },
  { when: 'BeforeDay', title: 'Prep: day before' },
];

function PrepItem({ prep, recipeUrl, ctx }: { prep: CatalogPrepTask; recipeUrl?: string; ctx: CardContext }) {
  const done = ctx.facts.taskStates.get(prep.key)?.doneAt ?? null;
  return (
    <li className={`prep-item ${done ? 'done' : ''}`}>
      <div className="prep-item-text">
        <span className="prep-item-dish">
          {prep.dishName} {recipeUrl && <RecipeLink url={recipeUrl} />}
        </span>
        <strong>{prep.taskName}</strong>
        {prep.description && <span className="prep-item-description">{prep.description}</span>}
      </div>
      {done ? (
        <button type="button" className="btn btn-secondary" onClick={() => ctx.actions.undo(prep.key, 'done')}>
          Undo
        </button>
      ) : (
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => ctx.actions.finish(prep.key, new Date())}
        >
          Done
        </button>
      )}
    </li>
  );
}

export function PrepList({ ctx, mineOnly }: { ctx: CardContext; mineOnly: boolean }) {
  const dishes = catalog.dishes.filter((d) => {
    if (!mineOnly) return true;
    const facts = ctx.facts.dishes.get(d.name);
    return sameName(facts?.claimedBy ?? null, ctx.name) || sameName(facts?.cook ?? null, ctx.name);
  });
  return (
    <>
      {GROUPS.map(({ when, title }) => {
        const items = dishes.flatMap((d) => d.prep.filter((p) => p.when === when).map((p) => ({ p, url: d.recipeUrl })));
        if (items.length === 0) return null;
        return (
          <section key={when} className="mobile-section">
            <h2>{title}</h2>
            <ul className="prep-list">
              {items.map(({ p, url }) => (
                <PrepItem key={p.key} prep={p} recipeUrl={url} ctx={ctx} />
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
