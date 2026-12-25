import { describe, expect, it } from 'vitest';
import { catalog } from '../data/catalog';
import type { Facts, Plan, PlannedTask, TaskKey, TaskState } from '../types';
import { solve } from './solve';
import { toSolveInput } from './solveInput';

const MIN = 60_000;
const DINNER = new Date('2026-12-25T15:00:00Z');
const minutes = (from: Date, n: number) => new Date(from.getTime() + n * MIN);

const emptyState: TaskState = { startedAt: null, startedBy: null, doneAt: null, doneBy: null, nudgeAckedAt: null };

function makeFacts(states: Record<string, Partial<TaskState>> = {}, sharedNow = minutes(DINNER, -8 * 60)): Facts {
  return {
    dinnerTime: DINNER,
    taskStates: new Map(Object.entries(states).map(([k, s]) => [k as TaskKey, { ...emptyState, ...s }])),
    dishes: new Map(),
    sharedNow,
  };
}

async function planFor(facts: Facts): Promise<Plan> {
  const input = toSolveInput(facts);
  if (!input) throw new Error('dinner time unset');
  return solve(input);
}

function solved(plan: Plan) {
  if (plan.kind === 'impossible') throw new Error(plan.reason);
  return plan;
}

const task = (tasks: PlannedTask[], key: string) => {
  const found = tasks.find((t) => t.key === key);
  if (!found) throw new Error(`no task ${key}`);
  return found;
};

const chainMinutes = (dish: (typeof catalog.dishes)[number]) =>
  dish.scheduled.reduce((sum, t) => sum + t.durationMinutes, 0);

describe('catalog keys', () => {
  it('suffixes repeated task names within a dish', () => {
    const gammon = catalog.dishes.find((d) => d.name === 'Gammon')!;
    expect(gammon.scheduled.map((t) => t.key)).toEqual([
      'Gammon/boil',
      'Gammon/rest',
      'Gammon/roast',
      'Gammon/glaze',
      'Gammon/rest (2)',
    ]);
  });
});

describe('fresh plan', () => {
  it('meets dinner, starting at dinner minus the longest dish chain', async () => {
    const plan = solved(await planFor(makeFacts()));
    expect(plan.kind).toBe('onTime');

    // The turkey chain (roast 210 + stock 30 + rest 30) is the longest, so no start can be
    // later than dinner - 270; the solver reaching that bound means no machine forces earlier.
    const criticalPath = Math.max(...catalog.dishes.map(chainMinutes));
    expect(criticalPath).toBe(270);
    const earliest = Math.min(...plan.tasks.map((t) => t.start.getTime()));
    expect(earliest).toBe(minutes(DINNER, -criticalPath).getTime());
    expect(Math.max(...plan.tasks.map((t) => t.end.getTime()))).toBe(DINNER.getTime());
  });

  it('respects task order and machine capacity', async () => {
    const plan = solved(await planFor(makeFacts()));
    for (const dish of catalog.dishes) {
      const planned = dish.scheduled.map((t) => task(plan.tasks, t.key));
      planned.slice(1).forEach((t, i) => expect(t.start.getTime()).toBeGreaterThanOrEqual(planned[i].end.getTime()));
    }
    for (const machine of catalog.machines) {
      const onMachine = plan.tasks.filter((t) => t.machine === machine.name);
      for (const t of onMachine) {
        const concurrent = onMachine.filter((o) => o.start <= t.start && o.end > t.start);
        expect(concurrent.length).toBeLessThanOrEqual(machine.maxCapacity);
      }
    }
  });

  it('finishes tasks as far ahead of dinner as they ask', async () => {
    const plan = solved(await planFor(makeFacts()));
    for (const t of catalog.dishes.flatMap((d) => d.scheduled)) {
      expect(task(plan.tasks, t.key).end.getTime()).toBeLessThanOrEqual(minutes(DINNER, -t.aheadMinutes).getTime());
    }
  });

  it('gives identical plans for identical facts', async () => {
    const a = await planFor(makeFacts());
    const b = await planFor(makeFacts());
    expect(a).toEqual(b);
  });

  it('does not schedule unstarted tasks before the shared now', async () => {
    const sharedNow = minutes(DINNER, -280);
    const plan = solved(await planFor(makeFacts({}, sharedNow)));
    expect(Math.min(...plan.tasks.map((t) => t.start.getTime()))).toBeGreaterThanOrEqual(sharedNow.getTime());
  });
});

describe('live recalculation', () => {
  it('starting the turkey 20 minutes late moves dinner and shifts dependents', async () => {
    const fresh = solved(await planFor(makeFacts()));
    const startedAt = minutes(DINNER, -250);
    const plan = await planFor(makeFacts({ 'Turkey/roast': { startedAt } }, startedAt));
    if (plan.kind !== 'late') throw new Error(`expected late, got ${plan.kind}`);

    expect(plan.earliestDinner).toEqual(minutes(DINNER, 20));
    expect(plan.dinnerTime).toEqual(DINNER);

    const roast = task(plan.tasks, 'Turkey/roast');
    expect(roast.status).toBe('started');
    expect(roast.start).toEqual(startedAt);
    expect(task(plan.tasks, 'Turkey/make stock').start).toEqual(roast.end);
    expect(task(plan.tasks, 'Turkey/make stock').start).toEqual(
      minutes(task(fresh.tasks, 'Turkey/make stock').start, 20),
    );
    expect(task(plan.tasks, 'Turkey/rest').end).toEqual(plan.earliestDinner);
  });

  it('a slip eats into the time ahead of dinner instead of moving dinner', async () => {
    const startedAt = minutes(DINNER, -75);
    const others = catalog.dishes.flatMap((d) => d.scheduled).filter((t) => t.key !== 'Roast Potatoes/roast');
    const states: Record<string, Partial<TaskState>> = Object.fromEntries(others.map((t) => [t.key, { doneAt: startedAt }]));
    const plan = await planFor(makeFacts({ ...states, 'Roast Potatoes/roast': { startedAt } }, startedAt));
    expect(plan.kind).toBe('onTime');
    expect(task(solved(plan).tasks, 'Roast Potatoes/roast').end).toEqual(minutes(DINNER, -5));
  });

  it('still plans an unstarted task that can no longer finish as far ahead as it asks', async () => {
    const now = minutes(DINNER, -75);
    const others = catalog.dishes.flatMap((d) => d.scheduled).filter((t) => t.key !== 'Roast Potatoes/roast');
    const states = Object.fromEntries(others.map((t) => [t.key, { doneAt: now }]));
    const plan = await planFor(makeFacts(states, now));
    expect(plan.kind).toBe('onTime');
    expect(task(solved(plan).tasks, 'Roast Potatoes/roast').start).toEqual(now);
  });

  it('starting the turkey early stays on time with the turkey fixed', async () => {
    const startedAt = minutes(DINNER, -280);
    const plan = solved(await planFor(makeFacts({ 'Turkey/roast': { startedAt } }, startedAt)));
    expect(plan.kind).toBe('onTime');
    expect(task(plan.tasks, 'Turkey/roast').start).toEqual(startedAt);
  });

  it('treats a task done without a start as started and finished together', async () => {
    const now = minutes(DINNER, -240);
    const doneAt = minutes(DINNER, -245);
    const plan = solved(await planFor(makeFacts({ 'Gammon/boil': { doneAt } }, now)));
    const boil = task(plan.tasks, 'Gammon/boil');
    expect(boil.status).toBe('done');
    expect(boil.start).toEqual(doneAt);
    expect(boil.end).toEqual(doneAt);
  });

  it('keeps started and done tasks at their real times', async () => {
    const boilStart = minutes(DINNER, -260);
    const boilDone = minutes(DINNER, -200);
    const plan = solved(
      await planFor(makeFacts({ 'Gammon/boil': { startedAt: boilStart, doneAt: boilDone } }, boilDone)),
    );
    const boil = task(plan.tasks, 'Gammon/boil');
    expect([boil.start, boil.end]).toEqual([boilStart, boilDone]);
  });

  it('a nudge acknowledgement, claim or cook does not change the plan input', async () => {
    const startedAt = minutes(DINNER, -250);
    const base = makeFacts({ 'Turkey/roast': { startedAt } }, startedAt);
    const acked = makeFacts({ 'Turkey/roast': { startedAt, nudgeAckedAt: new Date() }, 'Gammon/boil': { nudgeAckedAt: new Date() } }, startedAt);
    acked.dishes.set('Turkey', { claimedBy: 'Sam', cook: 'Alex' });
    expect(toSolveInput(acked)).toEqual(toSolveInput(base));
    expect(await planFor(acked)).toEqual(await planFor(base));
  });

  it('ignores prep and unknown task keys', () => {
    const facts = makeFacts({ 'Turkey/prep': { doneAt: DINNER }, 'Nope/nothing': { startedAt: DINNER } });
    expect(toSolveInput(facts)?.fixed).toEqual([]);
  });
});
