# Implementation Plan: Family Collaboration

**Branch**: `003-family-collaboration` | **Date**: 2026-12-05 | **Spec**: [spec.md](./spec.md)

## Summary

Drop the .NET backend. The frontend solves the schedule itself with [cpsat-js](https://github.com/owen-lacey/cpsat-js) (CP-SAT compiled to WebAssembly) and shares state through Supabase. Supabase stores only **facts** (dinner time, task starts and finishes, claims, cooks, nudge acknowledgements), never a schedule. Every device runs the same deterministic solve on the same facts, so every device shows the same plan.

**Scope**: one event (this Christmas). No event ID in the data model.

## Architecture

```
 Tablet (Gantt)        Phone (tasks)        Phone (tasks)
 ┌───────────────┐    ┌───────────────┐    ┌───────────────┐
 │ facts ─► solve│    │ facts ─► solve│    │ facts ─► solve│
 │  (cpsat-js)   │    │  (cpsat-js)   │    │  (cpsat-js)   │
 └──────┬────────┘    └──────┬────────┘    └──────┬────────┘
        │   read / write facts + Realtime changes │
        └──────────────────┬──────────────────────┘
                           ▼
              Supabase (autoturkey_* tables, RLS)
```

- **Static site on Vercel.** Vite + React. No server.
- **dishes.json** moves into the frontend as a bundled module.
- **Solver**: a TypeScript port of `ScheduleOptimizer.cs` on cpsat-js, using the portable (single-thread) build, run in a Web Worker so the UI never blocks.
- **Sync**: supabase-js Realtime subscription on the `autoturkey_*` tables. Any change re-fetches the facts and re-solves.

## Key Decisions

### Solve on every device, not on a server

| Option | Verdict |
|---|---|
| .NET API + OR-Tools (current) | Rejected: needs a Linux container for OR-Tools native libs, a second language, and a server to host |
| Node API + cpsat-js | Fallback: one place solves, but still a server to host and deploy |
| **Every client solves from shared facts** | **Chosen**: no server; devices never write a schedule, so concurrent taps can't conflict |

Determinism requirements, all of which must hold for devices to agree:

- `numWorkers: 1`. Every solve reaches the proven optimum long before any time limit, so the result doesn't depend on machine speed (see Performance).
- The same cpsat-js version and the same `dishes.json` on every device. Both ship in the same bundle.
- **"Now" is shared, not the wall clock.** Unstarted tasks may not start before the `updated_at` of the most recent fact, not the device's clock at solve time. Otherwise two devices solving a few seconds apart get different plans. If time passes with no change, an unstarted task drifts past its planned start; it gets nudged (US6) and shows as **late**. Starting it records a fact, which triggers a re-solve.

Fallback if phones turn out too slow: move the same TS solver into a Node function that writes the solved plan. Nothing else changes.

### Performance (spike, 2026-12-05)

The current model was ported to cpsat-js 1.5.1 and run in Node on an Apple Silicon Mac (portable build, 1 worker): 22 timed tasks, 4 machines, horizon 1630 min.

| Scenario | Status | Wall time |
|---|---|---|
| Fresh plan (first solve, includes warm-up) | OPTIMAL | ~93 ms |
| Fresh plan (repeat) | OPTIMAL | ~39 ms |
| Turkey started 10 min early, gammon done | OPTIMAL | 3 ms |
| Turkey started 20 min late | INFEASIBLE | 1 ms |
| Earliest-dinner solve after the late start | OPTIMAL (dinner +20 min) | 5 ms |
| Threaded build, 8 workers, fresh plan | OPTIMAL | ~84 ms (no gain) |

- Three separate processes produced byte-identical plans.
- Even if a mid-range phone is 5× slower, the worst case is about 0.5 s, well inside SC-002. The remaining cost is the one-time download of the 6 MB WASM file, which the browser caches.
- **The turkey has zero slack.** The objective schedules everything as late as possible, so any late turkey start pushes dinner back. That's why due-now nudges (US6) matter.

### Objective: add a tie-break for a stable plan

The current objective only maximises the earliest start. Tasks off the critical path can land anywhere in their slack, so after a re-solve they may jump, and a nudge could fire for a task that then moves. The new objective is lexicographic: first maximise the earliest start (as today), then maximise the sum of all starts, so every task runs as late as possible. In CP-SAT this is either one weighted objective (`earliest * BIG + sum(starts)`) or two solves, the second fixing the first's optimum.

### Portable build, not threaded

The threaded build needs `SharedArrayBuffer`, so the site would have to send COOP/COEP headers. The spike shows no speed gain on this model.

Vite config needs `optimizeDeps: { exclude: ['cpsat-js'] }` (see the cpsat-js README).

### cpsat-js changes

| Gap | Impact | Action |
|---|---|---|
| No `newOptionalIntervalVar`: `IntervalVar` isn't a `Constraint`, so it has no `onlyEnforceIf` | Machine capacity (one optional interval per machine copy, `Hob #1`–`#4`, exactly one present) can't be expressed through the API | Add `newOptionalIntervalVar(start, size, end, isPresent, name)`: an interval constraint with `enforcementLiteral = [isPresent]`. The spike did exactly this through `toProto()` and it solves correctly |
| `LinearExpr.plus(intVar)` throws (`other.terms is not iterable`) | Summing literals needs `LinearExpr.fromVarIndex` wrapping | Accept `LinearExprLike` in `LinearExpr.plus` |
| README documents `maxDeterministicTime` and `randomSeed`, but 1.5.1 doesn't implement them | None today: solves finish optimal in milliseconds | Ship them, or drop them from the README |

`addMinEquality` isn't needed: `earliest <= start_i` for every task, while maximising `earliest`, gives the same optimum.

### Identity: localStorage name

No auth. On first visit the app asks for a name, saves it to `localStorage`, and sends it with every write as `updated_by`. Claims and cooks can be set for anyone: the picker defaults to you and lists every name already seen in the facts, plus free text. Anyone can change or clear them. Without logins, permissions couldn't be enforced anyway. Security relies on the link not being guessable and on RLS limiting the anon key to the `autoturkey_*` tables.

### Due-now nudges: in-app modal, shared acknowledgement

- **Trigger**: a task with no `started_at`, whose planned start ≤ wall clock, and with no `nudge_acked_at`. Nudges are UI, so they use each device's wall clock; only the plan uses the shared "now". A 15 s interval timer re-checks.
- **Where**: the tablet (Gantt view) always; on phones, only the dish's cook, or every phone if the dish has no cook.
- **Acknowledge**: anonymous; writes `nudge_acked_at` on the task's `autoturkey_task_state` row. Realtime clears it on every device. Starting the task also clears it. An acknowledged task is never nudged again, even if a re-solve moves it.
- **Several due at once**: one modal listing them.
- **Attention**: `navigator.vibrate` where supported (Android; iOS Safari ignores it) and a short sound on the tablet.
- **No push notifications.** A locked phone gets nothing; the tablet is the backstop. Push would need a server-side sender that knows the plan, which this architecture deliberately avoids.

### Sync: Realtime, not polling

supabase-js is already in the bundle for reads and writes, so Realtime adds just one subscription. It meets SC-001 without polling load.

## Data Model (Supabase)

Tasks are identified by a stable key, `"<dish>/<task>"`, built from `dishes.json`. No rows are created up front.

```sql
create table autoturkey_settings (
  key        text primary key,          -- 'dinner_time'
  value      text not null,
  updated_by text not null,
  updated_at timestamptz not null default now()
);

create table autoturkey_task_state (
  task_key       text primary key,      -- 'Turkey/roast'
  started_at     timestamptz,
  started_by     text,
  done_at        timestamptz,
  done_by        text,
  nudge_acked_at timestamptz,
  updated_at     timestamptz not null default now()
);

create table autoturkey_dishes (
  dish_name  text primary key,          -- 'Roast Potatoes'
  claimed_by text,                      -- bringing it ("we'll bring that")
  cook       text,                      -- responsible in the kitchen; gets nudges
  updated_by text not null,             -- who made the change
  updated_at timestamptz not null default now()
);
```

- **Undo** clears `done_*`, or `started_*` if the task isn't done.
- **Concurrent Start**: the write is an upsert that keeps `least(existing.started_at, new.started_at)`, so the earliest start wins.
- **Prep tasks** (`PrepTaskWhen`) use `autoturkey_task_state` with the same key scheme. They only need `done_*`.
- **Known names** for the pickers: the distinct `*_by`, `claimed_by` and `cook` values across all tables.
- **Shared "now"** = the max `updated_at` across `autoturkey_settings` and `autoturkey_task_state`. Claims, cooks and acks don't move the plan.
- **RLS**: enable RLS on all three tables, with `select`/`insert`/`update`/`delete` policies for `anon`. Add the three tables to the `supabase_realtime` publication.

## Solver Changes vs. Current

| Constraint | Current | New |
|---|---|---|
| Done task | n/a | interval fixed to `[started_at, done_at]` |
| Started task | n/a | start fixed to `started_at`, nominal duration |
| Unstarted task | start ≥ horizon start | start ≥ shared "now" |
| Dinner time | all dishes end at dinner | unchanged; if infeasible, re-solve to minimise the latest end and show it as the earliest achievable dinner (info only; the stored dinner time is not changed) |
| Objective | maximise earliest start | maximise earliest start, then the sum of all starts (stable plan) |
| Claimed dish | n/a | no change: claims are information only and still cooked here |

## Project Structure

```
frontend/src/
  data/dishes.json            # moved from backend
  solver/
    buildModel.ts             # port of ScheduleOptimizer.cs
    solve.ts                  # cpsat-js wrapper, numWorkers: 1
    solver.worker.ts          # runs solve off the main thread
    solve.test.ts             # determinism, fixed/late, infeasible → earliest dinner
  services/supabase.ts        # client + fact reads/writes
  hooks/useFacts.ts           # fetch + Realtime subscription
  hooks/usePlan.ts            # facts → solve → plan
  hooks/useIdentity.ts        # localStorage name
  hooks/useNudges.ts          # due-now tasks for this device
  components/NamePicker.tsx   # me / known names / free text
  components/NudgeModal.tsx
  views/GanttView.tsx         # tablet
  views/MobileView.tsx        # phone
backend/                      # deleted
```

## Configuration

| Env var (Vercel + `frontend/.env.local`) | Source |
|---|---|
| `VITE_SUPABASE_URL` | SDOKB project |
| `VITE_SUPABASE_ANON_KEY` | SDOKB project |

The service role key is not used. The browser only needs the anon key.

## Risks

- **Phone speed** was measured on a Mac, not a phone. Confirm on a real phone (T011); a 25× margin makes failure unlikely.
- **Anon key is public.** RLS is the only thing protecting the data, so scope the policies to `autoturkey_*`.
- **Determinism across devices** depends on the shared "now" and a single worker. A test must prove that two solves of the same facts produce identical plans.
- **Locked phones miss nudges.** The tablet is the backstop.
