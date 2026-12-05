import { NamePicker } from '../../components/NamePicker';
import type { CardContext } from './cardContext';

export function DishHeader({ dishName, ctx }: { dishName: string; ctx: CardContext }) {
  const { claimedBy, cook } = ctx.facts.dishes.get(dishName) ?? { claimedBy: null, cook: null };
  return (
    <div className="dish-header">
      <span className="dish-name">{dishName}</span>
      <div className="dish-people">
        <NamePicker
          label="Bringing"
          value={claimedBy}
          me={ctx.name}
          known={ctx.known}
          onChange={(by) => ctx.actions.claim(dishName, by)}
        />
        <NamePicker
          label="Cook"
          value={cook}
          me={ctx.name}
          known={ctx.known}
          onChange={(next) => ctx.actions.setCook(dishName, next)}
        />
      </div>
    </div>
  );
}
